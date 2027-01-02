// Las lagartijas (las pidió el dueño el 29 dic, pensando en que un día una se vuelva gigante).
// Cómo son las de verdad (la lagartija de los muros, Podarcis muralis; en.wikipedia.org/wiki/Podarcis_muralis, animalia.bio/common-wall-lizard) y qué se tomó:
// · Miden unos 20 centímetros con la cola. Viven entre piedras, muros, matas y troncos, y trepan muy bien.
// · Son de día y de sangre fría: a la mañana salen lentas de su grieta y se aplastan al sol hasta calentarse. De noche y con lluvia, a la grieta.
// · Cazan grillos, saltamontes, arañas, orugas, escarabajos, moscas: corren un tramo, frenan, miran y vuelven a correr.
// · Cada una vive sola. Los machos cuidan un lugar: se paran altos, inflan la garganta y se miden. Los colores de abajo dicen quiénes son.
// · Si algo las agarra, sueltan la cola, que se sigue moviendo sola y distrae al cazador (en.wikipedia.org/wiki/Autotomy). Les vuelve a crecer, más
//   corta y más gris. Perderla cuesta: ahí guardan sus reservas (pmc.ncbi.nlm.nih.gov/articles/PMC6904483).
// · La hembra entierra de 3 a 10 huevos, dos o tres veces por año. Las crías nacen sabiendo todo y se arreglan solas.
// Decisiones del juego: un mes son dos días. La cola tarda cuatro días y medio en volver, y de cada puesta se siguen solo las crías que pasan los
// primeros días. En invierno, si vienen bien comidas, pasan casi todo el día metidas en la grieta.
import { onesOf } from './kinds.js';
import { being, gnat } from './being.js';
import { hatch } from './hatching.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { clamp } from '../core/math.js';
import { coldAt } from './frost.js';
import { COLD, freezing, heatSay, pace, warmOf } from './cold-blood.js?v=938';
import { burst } from '../core/fx.js';
import { YEAR } from '../core/calendar.js?v=938';
import { fed } from './vitals.js';
import { groundVia, lineDry } from './ground-path.js';
import { treads } from './ford.js';
import { goingHome, homeward, rateAt } from './habitat.js';
import { die, mindOfC, notices, scared } from './critter-mind.js';
import { accepts, farFor, inMood, ownHours } from '../ai/own-hours.js?v=938';
import { hunterName } from './critters.js';
import { openSpot, openRoute } from './open-spot.js';
import { onWall } from './height.js';
import { pounceOn } from './bite.js';
import { ignore, unbothered } from './harmless.js';
import { creviceAt, creviceKind, perchOf } from './crevice.js';
import { icy } from './ice-isle.js';
import { decide, foodMemory } from '../ai/critter-brain.js';
import { breedBlockC } from '../ai/vitality.js';
import { restless, setOff, settle, leg, tallyMove } from '../ai/moving.js';
import { dangerAt, remember } from '../ai/mind.js';
import { ate } from '../ai/diet.js';
import { eats } from '../data/foodweb.js';
import { startFew } from './start-count.js';
import { afloatNow } from './flood.js';
import { hatchable, count } from './egg-fate.js';
import { coldTile } from './bug-cold.js';

const DAY = TICKS_PER_DAY;
const STEP = 0.03, DART = 0.085, FLEE = 0.12, SCALE = 0.022, CARRY = 1.2 * DAY, HATCH = 0.2 * YEAR, GROW = 0.375 * YEAR, REGROW = 4.5 * DAY, SNAP = 0.17;   // SNAP: a qué distancia llega la boca
const BITE = { cricket: 0.26, hopper: 0.24, caterpillar: 0.24, spider: 0.18, beetle: 0.2, butterfly: 0.18, fly: 0.12, mosquito: 0.06, maggot: 0.1, termite: 0.06, ant: 0.04 };
const NAME = { cricket: 'un grillo', hopper: 'un saltamontes', caterpillar: 'una oruga', spider: 'una araña', beetle: 'un escarabajo', butterfly: 'una mariposa', fly: 'una mosca', mosquito: 'un mosquito', maggot: 'una larva', termite: 'una termita', ant: 'una hormiga' };
const ME = [0.2, 0.2, 0.03];

export const newLizard = (sex, x, y, rng, extra = {}) => (being({ k: 'lizard', x, y, z: 0, s: 'still', t: 20, face: rng() < 0.5 ? -1 : 1, sex, ph: rng() * 6, sz: 0.9 + rng() * 0.2, home: null, tail: 1, tx: x, ty: y, ...extra }));
const tileOf = (grid, x, y) => { const X = Math.floor(x), Y = Math.floor(y); return grid.inside(X, Y) ? Y * grid.w + X : -1; };
const others = (grid, o) => onesOf(grid, 'lizard').filter(c => c !== o && c.k === 'lizard' && !c.gone);
const sunny = (o, env) => ownHours(o, env, 6.8, 18.3);                     // cada una a su hora (ai/own-hours.js)
const CLOSE = 0.75;                                                        // a cuánto se miden o se cortejan, sin encimarse
const free = (grid, x, y) => grid.passable(Math.floor(x), Math.floor(y), false);
export const inCrack = c => c.s === 'den';
const HOT = 0.72;                                                        // ya entró en calor y sale a cazar
const doze = (grid, o) => coldAt(grid, o.x, o.y) && (o.vf ?? 1) > 0.4 && o.preg == null;   // con frío de verdad, casi todo adentro

// ---- caminar: un tramo rápido, un frenazo y otro tramo ----
function step(grid, o, x, y, v) {
  v *= pace(o) * (o.sk ?? 1) * (0.6 + 0.4 * (o.sz ?? 1)); const p = o.via?.[0]; if (p) { x = p[0]; y = p[1]; }
  const dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy);
  if (d <= v) { o.x = x; o.y = y; if (!p) return true; o.via.shift(); if (!o.via.length) o.via = null; return false; }
  const nx = o.x + dx / d * v, ny = o.y + dy / d * v; if (!treads(grid, o, nx, ny) && free(grid, o.x, o.y)) { o.via = null; return 'wall'; }
  o.x = nx; o.y = ny; o.hx = dx / d; o.hy = dy / d; if (Math.abs(dx) > d * 0.15) o.face = dx > 0 ? 1 : -1; return false;
}
function goTo(grid, o, x, y, next, v = STEP) {
  o.via = null;
  const round = v === FLEE ? null : openRoute(grid, o.x, o.y, x, y, ME, (a, b) => free(grid, a, b));
  if (round) { if (round.length > 1) o.via = round; } else if (!lineDry(grid, o.x, o.y, x, y)) { const way = groundVia(grid, o.x, o.y, x, y, 1500, o); if (!way?.length) return false; o.via = way.map(p => [p[0], p[1]]); }
  o.s = 'walk'; o.tx = x; o.ty = y; o.next = next; o.v = v; o.t = 1400; return true;
}
function spot(grid, rng, o, cx, cy, r) {
  let best = null, bs = 1e9;
  for (let k = 0; k < 24; k++) {
    const a = rng() * 6.283, d = r * (0.3 + 0.7 * rng()), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, i = tileOf(grid, x, y);
    if (i < 0 || !free(grid, x, y) || grid.lakeWet?.[i] || !(grid.rocky?.[i] || k > 17 && !best || openSpot(grid, x, y, ME)) || rateAt(grid, 'lizard', x, y, o.likes) === 'bad' || !lineDry(grid, o.x, o.y, x, y)) continue;
    const s = dangerAt(o, x, y) * 6 + rng() * 2; if (s < bs) { bs = s; best = [x, y]; }
  }
  return best;
}
const halt = (o, t) => { o.s = 'still'; o.t = t; o.next = null; o.via = null; o.prey = null; o.tx = o.x; o.ty = o.y; };
const roomy = (grid, i) => i >= 0 && !grid.built[i] && !grid.farm?.[i] && !grid.road?.[i] && !grid.lakeWet?.[i] && !grid.brook?.[i] && !(grid.fire?.[i]) && !icy(grid, i) && free(grid, ...creviceAt(grid, i));
const goHome = (grid, o, v = STEP * 1.6) => o.home != null && goTo(grid, o, ...creviceAt(grid, o.home), 'den', v);

// ---- la grieta ----
const LIKE = { rock: 0, cleft: 1, bark: 3, bush: 4, soil: 9 };                      // cuánto le cuesta conformarse con cada lugar
function makeHome(grid, rng, o) {
  const taken = new Set(others(grid, o).map(c => c.home)), X = Math.floor(o.x), Y = Math.floor(o.y); let best = null, bs = 1e9;
  for (let k = 0; k < 90; k++) {
    const x = X + Math.floor((rng() - 0.5) * 17), y = Y + Math.floor((rng() - 0.5) * 17), i = tileOf(grid, x + 0.5, y + 0.5);
    if (i < 0 || taken.has(i) || !roomy(grid, i)) continue;
    const kind = creviceKind(grid, i), [a, b] = creviceAt(grid, i); if (kind === 'soil' && !openSpot(grid, a, b, ME)) continue;
    const s = Math.hypot(a - o.x, b - o.y) * 0.5 + LIKE[kind] + (rateAt(grid, 'lizard', a, b, o.likes) === 'home' ? 0 : 4) + dangerAt(o, a, b) * 5; if (s >= bs || !lineDry(grid, o.x, o.y, a, b)) continue;
    bs = s; best = i;
  }
  if (best != null && goTo(grid, o, ...creviceAt(grid, best), 'nest')) { o.site = best; return; }
  const p = spot(grid, rng, o, o.x, o.y, 7); if (!p || !goTo(grid, o, p[0], p[1], 'on')) halt(o, 120);
}
// Trepa a su piedra (o al tronco) y baja. true: llegó. El cuerpo se inclina según o.s (render/lizard-body.js).
function scale(grid, o, up, v) {
  const p = perchOf(grid, o.home ?? -1), c = o.home != null ? creviceAt(grid, o.home) : null; if (!p) { o.z = Math.max(0, o.z - v); return !(o.z > 0); }
  o.z = clamp(o.z + (up ? v : -v), 0, p[2]); const k = o.z / p[2]; o.x = c[0] + (p[0] - c[0]) * k; o.y = c[1] + (p[1] - c[1]) * k; return up ? k >= 1 : k <= 0;
}
// Agarrada de un paredón (la soltaron ahí, o se cayó la tierra al lado): trepa bien, así que baja derecho al piso firme más cercano.
function offWall(grid, o) {
  const G = grid.height; if (!onWall(grid, o.x, o.y)) return false; const X = Math.floor(o.x), Y = Math.floor(o.y); let best = null, bd = 1e9;
  for (let v = Y - 6; v <= Y + 6; v++) for (let u = X - 6; u <= X + 6; u++) { if (!grid.inside(u, v) || !grid.passable(u, v, false)) continue; const i = v * grid.w + u, x = G.near[i] ? G.sx[i] : u + 0.5, y = G.near[i] ? G.sy[i] : v + 0.5, d = Math.hypot(x - o.x, y - o.y); if (d < bd && !onWall(grid, x, y)) { bd = d; best = [x, y]; } }
  if (!best) return false; o.via = null; o.s = 'walk'; [o.tx, o.ty] = best; o.next = 'on'; o.v = STEP; o.t = 1400; return true;
}
const basks = (grid, o) => o.home != null && !!perchOf(grid, o.home) && !coldAt(grid, o.x, o.y);

// ---- cazar ----
function spy(grid, o) {
  const vf = o.vf ?? 1; if (vf > 0.92) return null; const r = 2.2 + (1 - vf) * 2.6; let best = null, bd = r;
  for (const b of grid.bugs ?? []) {
    if (!BITE[b.k] || b.gone || b.net != null || b === o.lost || (b.z ?? 0) > 0.3 || (b.k === 'beetle' && (b.s === 'under' || b.s === 'pupa')) || (b.k === 'spider' && o.young)) continue;
    const dx = b.x - o.x, dy = b.y - o.y; if (Math.abs(dx) > r || Math.abs(dy) > r) continue;
    const d = Math.hypot(dx, dy) * (BITE[b.k] < 0.08 ? 1.8 : 1); if (d < bd && free(grid, b.x, b.y) && lineDry(grid, o.x, o.y, b.x, b.y)) { bd = d; best = b; }
  }
  return best;
}
function snap(grid, rng, o, tick) {
  const b = o.prey; o.prey = null; o.face = b.x >= o.x ? 1 : -1;
  if (rng() > (o.young ? 0.6 : 0.78) - (gnat(b) || b.k === 'hopper' || b.k === 'butterfly' ? 0.2 : 0)) { o.lost = b; tallyMove(grid, 'lagartijaErra'); halt(o, 20); return; }
  const v = BITE[b.k]; die(b, 'lagartija'); o.meal = Math.min(0.5, v / (0.4 + 0.6 * (o.sz ?? 1))); o.ate = b.k; o.caught = (o.caught ?? 0) + 1; ate(o, b.k, true, v); tallyMove(grid, 'lagartijaCaza');
  if (o.mem) remember(o, 'food', Math.floor(o.x), Math.floor(o.y), tick, 0.4);
  o.s = 'eat'; o.t = 20 + Math.round(v * 220);                            // al grande lo sacude contra el suelo antes de tragarlo
}

// ---- las otras lagartijas ----
const season = (o, tick) => inMood(o, tick, 0.5);
const ready = (o, env) => !o.young && env.tick > (o.againAt ?? 0) && (o.vf ?? 0) > 0.45 && (o.tail ?? 1) > 0.3 && !breedBlockC(o);   // sin cola no le quedan reservas para criar
const willing = (f, env, tick) => f.sex === 'F' && season(f, tick) && ready(f, env) && f.preg == null && tick > (f.noT ?? 0);
function findBride(grid, o, env, tick) {
  if (!season(o, tick)) return null; let best = null, bd = 1e9; if (o.cant && tick > o.cant[1]) o.cant = null;
  for (const f of others(grid, o)) if (willing(f, env, tick) && o.no !== f.e && o.cant?.[0] !== f.e && f.s !== 'court') { const r = Math.hypot(f.x - o.x, f.y - o.y), d = farFor(o, f, r); if (r < 45 && d < bd) { bd = d; best = f; } }
  if (!best) o.no = null;                                                  // no hay otra: más adelante le insiste a la que no quiso
  return best;
}
const busy = c => c.young || c.with || c.z > 0.03 || ['den', 'dig', 'nest', 'eat', 'up', 'down'].includes(c.s) || (c.s === 'walk' && c.v === FLEE);
function pairUp(o, f, s, t) { for (const [a, b] of [[o, f], [f, o]]) { a.s = s; a.t = t; a.with = b; a.via = null; a.next = null; a.prey = null; a.face = b.x >= a.x ? 1 : -1; } }
function lookAround(grid, o, env, tick) {
  if (busy(o) || warmOf(o) < COLD || o.sex !== 'M') return false;
  for (const c of others(grid, o)) {
    if (busy(c) || warmOf(c) < COLD || Math.hypot(c.x - o.x, c.y - o.y) > 1.7 || Math.hypot(c.x - o.x, c.y - o.y) < 0.3) continue;
    if (c.sex === 'M' && tick - (o.beatAt ?? -1e9) > DAY && tick - (c.beatAt ?? -1e9) > DAY) { pairUp(o, c, 'duel', 240); return true; }
    if (c.sex === 'F' && season(o, tick) && ready(o, env) && willing(c, env, tick) && o.no !== c.e) { pairUp(o, c, 'court', 260); return true; }
  }
  return false;
}
function finish(grid, rng, o, env, tick) {                                // lo resuelve uno solo de los dos
  const f = o.with, duel = o.s === 'duel'; o.with = null; if (!f || f.with !== o) { halt(o, 30); return; } f.with = null;
  if (duel) {                                                             // casi nunca se muerden: gana el más grande, el más entero y el que está en su lugar
    const force = c => (c.sz ?? 1) * 1.4 + (c.vf ?? 0.5) * 0.5 + (c.tail ?? 1) * 0.3 + mindOfC(c).bold * 0.6 + rng() * 0.4 + (c.home != null && Math.hypot(c.home % grid.w + 0.5 - c.x, ((c.home / grid.w) | 0) + 0.7 - c.y) < 4 ? 0.5 : 0), [win, lose] = force(o) >= force(f) ? [o, f] : [f, o];
    lose.beatAt = tick; win.wins = (win.wins ?? 0) + 1; halt(win, 70); tallyMove(grid, 'lagartijaDuelo');
    const dx = lose.x - win.x || 1, dy = lose.y - win.y, d = Math.hypot(dx, dy) || 1, p = spot(grid, rng, lose, lose.x + dx / d * 4, lose.y + dy / d * 4, 2.5);
    if (lose.home != null && Math.hypot(lose.home % grid.w - win.x, ((lose.home / grid.w) | 0) - win.y) < 3) lose.home = null;   // perdió el lugar: se busca otro
    if (!p || !goTo(grid, lose, p[0], p[1], 'on', FLEE)) halt(lose, 30); return;
  }
  const m = o.sex === 'M' ? o : f, h = m === o ? f : o;
  if (accepts(h, m, tick)) { m.againAt = tick + 0.4 * DAY; h.againAt = tick + CARRY + 0.8 * DAY; h.preg = tick; h.mate = m; tallyMove(grid, 'lagartijaPareja'); } else { m.no = h.e; h.noT = tick + 500; }
  halt(m, 50); halt(h, 60);
}
// Los huevos enterrados: [{ x, y, at, n, par }], en critterState.lizNests (se guardan con las criaturas).
function lay(grid, rng, o, tick) {
  const n = 3 + Math.floor(rng() * 4 + (o.vf ?? 0.5) * 3.9), par = [o, o.mate && !o.mate.gone ? o.mate : null].map(p => (p?.mi ? { e: p.e, mi: p.mi, gen: p.gen ?? 0 } : null)).filter(Boolean);
  ((grid.critterState ??= {}).lizNests ??= []).push({ x: Math.round(o.x * 100) / 100, y: Math.round(o.y * 100) / 100, at: tick, n, ...(par.length ? { par: [par[0], par[1] ?? par[0]] } : {}) });
  o.preg = null; o.mate = null; o.vf = Math.max(0.1, (o.vf ?? 1) - 0.12); tallyMove(grid, 'lagartijaPone');
}
function digSpot(grid, rng, o) {
  for (let k = 0; k < 24; k++) { const x = o.x + (rng() - 0.5) * 6, y = o.y + (rng() - 0.5) * 6, i = tileOf(grid, x, y); if (i >= 0 && free(grid, x, y) && !icy(grid, i) && !grid.built[i] && !grid.farm?.[i] && !grid.road?.[i] && !grid.lakeWet?.[i] && !grid.brook?.[i] && openSpot(grid, x, y, [0.3, 0.3, 0.05]) && goTo(grid, o, x, y, 'dig')) return true; }
  return false;
}

// ---- cada tick ----
export function lizardStep(w, grid, rng, o, tick, env) {
  const beat = (tick + Math.floor(o.ph * 100)) % 100;
  if (beat === 0) {
    if ((o.tail ?? 1) < 1 && (o.vf ?? 1) > 0.3) o.tail = Math.min(1, Math.round((o.tail + 100 / REGROW) * 1e4) / 1e4);   // con hambre no le crece
    if (o.home != null && !roomy(grid, o.home)) { o.home = null; if (o.s === 'den') halt(o, 1); }
    if (!goingHome(o)) {
      if (o.mv) { if ((o.vf ?? 1) > 0.65) { settle(o, tick); o.home = null; } else if (tick - o.mv.at > 5 * DAY) o.mv = null; }
      else if (o.preg == null && !doze(grid, o) && restless(o, 100)) { setOff(o, tick, rng); if (o.z > 0.03) o.s = 'down'; else if (o.s === 'den') halt(o, 1); tallyMove(grid, 'lagartijaSeMuda'); }
    }
  }
  if (o.z > 0.03 && !['up', 'down'].includes(o.s) && !(o.home != null && perchOf(grid, o.home))) { o.s = 'down'; o.next = null; }   // le sacaron la piedra o le talaron el árbol
  const day = sunny(o, env), v = SCALE * pace(o);
  switch (o.s) {
    case 'up': if (!scale(grid, o, true, v)) return; o.s = 'bask'; o.t = 120 + Math.floor(rng() * 160); return;
    case 'down': if (!scale(grid, o, false, o.next === 'den' ? v * 3 : v)) return; if (o.next === 'den' && o.home != null) { o.next = null; o.s = 'den'; o.t = o.hide ?? 200; o.hide = null; return; } halt(o, 8); return;
    case 'bask': {
      if (o.z > 0.03 && tick % 10 === 0 && (o.vf ?? 1) < 0.8 && warmOf(o) > COLD && spy(grid, o)) { o.s = 'down'; o.next = null; return; }   // desde arriba ve lejos
      if (--o.t > 0 && day && !env.wet) return; if (warmOf(o) < HOT && day && !env.wet) { o.t = 80; return; }
      if (o.z > 0.03) { o.s = 'down'; o.next = day && !env.wet ? null : 'den'; return; } halt(o, 10); return;
    }
    case 'eat': if (--o.t > 0) return; fed(o, o.meal ?? 0); o.meal = null; halt(o, 15 + Math.floor(rng() * 30)); return;
    case 'duel': case 'court': { const f = o.with; if (!f || f.gone || f.with !== o || f.s !== o.s) { o.with = null; halt(o, 30); return; } o.face = f.x >= o.x ? 1 : -1;
      if ((o.s === 'duel' || o.sex === 'M') && tick % 20 < 13 && (Math.abs(f.x - o.x) > CLOSE || Math.abs(f.y - o.y) > 0.12)) step(grid, o, f.x - o.face * CLOSE * 0.96, o.s === 'duel' ? (o.y + f.y) / 2 : f.y, STEP * 0.7);   // se le va arrimando de a tramos, hasta quedar cabeza con cabeza
      if (--o.t <= 0) finish(grid, rng, o, env, tick); return; }
    case 'dig': if (o.t % 25 === 0) burst(o.x, o.y, 'soil', rng); if (--o.t > 0) return; lay(grid, rng, o, tick); halt(o, 20); return;
    case 'nest': if (creviceKind(grid, o.site ?? 0) === 'soil' && o.t % 25 === 0) burst(o.x, o.y, 'soil', rng); if (--o.t > 0) return; if (o.site != null && roomy(grid, o.site)) { o.home = o.site; o.x = creviceAt(grid, o.home)[0]; o.y = creviceAt(grid, o.home)[1]; } o.site = null; if (o.home != null) { o.s = 'den'; o.t = 60; } else halt(o, 30); return;
    case 'chase': {
      const b = o.prey; if (!b || b.gone || (b.z ?? 0) > 0.4 || --o.t <= 0) { o.lost = b; halt(o, 12); return; }
      const d = Math.hypot(b.x - o.x, b.y - o.y); if (d < SNAP) { snap(grid, rng, o, tick); return; }
      if (d > 0.5 && ((tick >> 1) + Math.floor(o.ph * 7)) % 11 > 7) return;   // corre, frena, mira, corre
      if (step(grid, o, b.x, b.y, DART) === 'wall') { o.lost = b; halt(o, 20); } return;
    }
    case 'walk': {
      const calm = o.v !== FLEE;
      if (calm && !['den', 'nest', 'dig'].includes(o.next) && (tick + Math.floor(o.ph * 10)) % 10 === 0 && !goingHome(o)) { if ((o.vf ?? 1) < 0.85) { const b = spy(grid, o); if (b) { chase(o, b); return; } } if (lookAround(grid, o, env, tick)) return; }
      if (calm && (o.frozen > tick || ((tick >> 2) + Math.floor(o.ph * 5)) % 13 > 8)) return;   // se queda dura y con la cabeza levantada
      const r = step(grid, o, o.tx, o.ty, (o.v ?? STEP) * (calm ? 1.4 : 1));
      if (r === 'wall' || --o.t <= 0) { if (o.next === 'den') o.home = null; o.site = null; halt(o, 25); return; } if (r !== true) return;
      const nx = o.next; o.next = null;
      if (nx === 'den') { o.s = 'den'; o.t = o.hide ?? 120 + Math.floor(rng() * 160); o.hide = null; } else if (nx === 'nest' && o.site != null) { o.s = 'nest'; o.t = creviceKind(grid, o.site) === 'soil' ? 240 : 50; } else if (nx === 'dig') { o.s = 'dig'; o.t = 320; } else if (nx === 'up' && basks(grid, o)) o.s = 'up'; else halt(o, 15 + Math.floor(rng() * 40));
      return;
    }
    case 'den': {
      o.slow = doze(grid, o);
      if (--o.t > 0) return;
      if (!day || env.wet || coldAt(grid, o.x, o.y) && !o.mv && (o.vf ?? 1) > 0.3 || (o.slow && rng() < 0.9)) { o.t = 150 + Math.floor(rng() * 150); return; }
      o.slow = false; break;
    }
    default: {
      if (o.s !== 'still') halt(o, 20);
      if (day && (tick + Math.floor(o.ph * 10)) % 10 === 0 && !(o.frozen > tick)) { const b = spy(grid, o); if (b) { chase(o, b); return; } if (lookAround(grid, o, env, tick)) return; }
      if (--o.t > 0) return;
    }
  }
  think(grid, rng, o, tick, env, day);
}
const chase = (o, b) => { o.prey = b; o.s = 'chase'; o.t = 150; o.via = null; o.next = null; };
function think(grid, rng, o, tick, env, day) {
  if (offWall(grid, o)) return;
  const way = homeward(grid, o, mindOfC(o), tick, (x, y) => lineDry(grid, o.x, o.y, x, y));
  if (way) { o.home = null; if (!goTo(grid, o, way[0], way[1], 'on')) halt(o, 80); return; }
  const out = day && !env.wet;
  if (o.mv && !goingHome(o) && out) { const p = leg(grid, rng, o, o.mv, 6); if (o.home != null && Math.hypot(o.home % grid.w - o.x, ((o.home / grid.w) | 0) - o.y) > 9) o.home = null; if (!p || !goTo(grid, o, p[0], p[1], 'on', STEP * 1.4)) halt(o, 50); return; }
  if (o.home == null) { makeHome(grid, rng, o); return; }
  const [hx, hy] = creviceAt(grid, o.home), far = Math.hypot(hx - o.x, hy - o.y);
  if (!out) { if (o.s === 'den') { o.t = 150; return; } if (!goHome(grid, o, STEP * 1.8)) { o.home = null; halt(o, 30); } return; }
  if (warmOf(o) < (o.s === 'den' ? HOT : 0.5)) {                          // primero, entrar en calor
    if (basks(grid, o)) { if (far < 0.1) { o.s = 'up'; tallyMove(grid, 'lagartijaSol'); return; } if (goTo(grid, o, hx, hy, 'up')) return; }
    if (o.s === 'den') { const p = spot(grid, rng, o, hx, hy, 1.6); if (p && goTo(grid, o, p[0], p[1], 'on')) return; }
    o.s = 'bask'; o.t = 160; tallyMove(grid, 'lagartijaSol'); return;
  }
  if (o.preg != null && tick - o.preg > CARRY) { if (!digSpot(grid, rng, o)) halt(o, 80); return; }
  const bride = o.sex === 'M' && ready(o, env) ? findBride(grid, o, env, tick) : null, hungry = 1 - (o.vf ?? 1), noon = env.hour > 12 && env.hour < 15;
  const want = decide(o, tick, rng, { can: ['Rest', 'Hunt', 'Explore', ...(bride ? ['Court'] : [])], prey: 0.6, huntBelow: 0.92,
    extra: { Rest: 0.1 + (noon ? 0.25 : 0) + (1 - (o.ve ?? 1)) * 0.6 + (1 - (o.tail ?? 1)) * 0.25, Explore: 0.18, Hunt: hungry * 0.4, ...(bride ? { Court: 0.7 } : {}) } });
  if (want === 'Court') { if (goTo(grid, o, bride.x, bride.y, 'on', STEP * 1.5)) return; o.cant = [bride.e, tick + DAY]; }
  if (want === 'Rest') { if (basks(grid, o) && far < 9) { if (far < 0.1) { o.s = 'up'; return; } if (goTo(grid, o, hx, hy, 'up')) return; } halt(o, 160 + Math.floor(rng() * 160)); return; }
  const lim = 9 + hungry * 6, mem = want === 'Hunt' && rng() < 0.35 ? foodMemory(o, tick, 12) : null, cx = far > lim ? (o.x + hx) / 2 : o.x, cy = far > lim ? (o.y + hy) / 2 : o.y;
  const p = mem ? spot(grid, rng, o, mem.x, mem.y, 2) : spot(grid, rng, o, cx, cy, 3 + mindOfC(o).curious * 2 + hungry * 4);
  if (!p || !goTo(grid, o, p[0], p[1], 'on')) { if (far < 0.1 || !goHome(grid, o)) halt(o, 60); }
}

// ---- el peligro ----
// Corre a su grieta si la tiene cerca y el que viene no está en el medio; si no, para el otro lado.
export function lizardScare(grid, o, from = null, tick = grid.tickNow ?? 0) {
  if (o.s === 'den' || o.swim || o.aloft) return; o.fearAt = tick;
  if (o.with) { o.with.with = null; o.with = null; } if (o.meal != null) { fed(o, o.meal); o.meal = null; }
  o.prey = null; o.site = null; o.frozen = 0; o.hide = 90 + Math.floor(mindOfC(o).nervous * 200);
  if (o.z > 0.03) { o.s = 'down'; o.next = 'den'; return; }
  if (o.home != null) { const [x, y] = creviceAt(grid, o.home), d = Math.hypot(x - o.x, y - o.y); if (d < 0.08) { o.s = 'den'; o.t = o.hide; o.hide = null; return; } if (d < 8 && !(from && Math.hypot(from.x - x, from.y - y) < Math.min(d, 1.6)) && goTo(grid, o, x, y, 'den', FLEE)) return; }
  o.hide = null; const a0 = from ? Math.atan2(o.y - from.y, o.x - from.x) : o.ph;
  for (const [turn, L] of [[0, 3.5], [0.6, 3], [-0.6, 3], [1.2, 2.5], [-1.2, 2.5], [2, 1.5], [-2, 1.5]]) { const x = o.x + Math.cos(a0 + turn) * L, y = o.y + Math.sin(a0 + turn) * L; if (free(grid, x, y) && lineDry(grid, o.x, o.y, x, y) && goTo(grid, o, x, y, 'on', FLEE)) return; }
  halt(o, 20); o.frozen = tick + 80;
}
// Alguien le puso la boca encima. Si tiene cola para soltar, muchas veces se salva: el otro se queda con la cola. Devuelve lo que comió el cazador, contra
// lo que le daría entera, o 0 si no agarró nada.
const TAILS = 40;
export function catchLizard(grid, rng, c, by, tick, from = null) {
  if ((c.tail ?? 1) > 0.45 && !c.swim && rng() < 0.6) {
    const T = ((grid.critterState ??= {}).lizTails ??= []); T.push({ x: Math.round((c.x - (c.face ?? 1) * 0.12) * 100) / 100, y: Math.round(c.y * 100) / 100, at: tick, f: c.face ?? 1, sz: Math.round((c.sz ?? 1) * c.tail * 100) / 100, c: Math.floor(c.ph * 10) % 3, till: tick + 70 }); if (T.length > TAILS) T.shift();
    c.tail = 0; c.cut = (c.cut ?? 0) + 1; c.vf = Math.max(0.08, (c.vf ?? 1) - 0.12); c.cutAt = tick; tallyMove(grid, 'lagartijaSueltaCola'); if (c.s === 'den') return 0.2;
    lizardScare(grid, c, from, tick); return 0.2;
  }
  die(c, by); burst(c.x, c.y, 'dust'); return 1;
}
const SNAKES = new Set(['snake', 'viper', 'cobra']);
export function lizardReact(w, grid, rng, list, tick, env, closest) {
  for (const c of list) {
    if (c.k !== 'lizard' || c.gone || c.aloft || c.swim) continue;
    const hid = c.s === 'den', t = closest(c.x, c.y, hid ? 0.9 : 3.2, o => o.kind !== 'boat' && !o.asleep); if (!t) continue;
    const { o, d } = t, foe = eats(o.id, 'lizard'); if (hid && !(foe && SNAKES.has(o.id))) continue;   // en la grieta solo entra la cabeza de una serpiente
    if (foe && d < 1 && tick - (c.cutAt ?? -1e9) > 60 && (w.get(o.e, 'Needs')?.hunger ?? 1) < 0.8 && rng() < (hid ? 0.02 : c.z > 0.3 ? 0.08 : 0.2) && pounceOn(w, grid, o.e, c.x, c.y, tick, 60)) {
      const got = catchLizard(grid, rng, c, hunterName(w, o.e), tick, o), n = w.get(o.e, 'Needs'), b = w.get(o.e, 'Brain'); if (n) n.hunger = Math.min(1, n.hunger + 0.12 * got); if (got < 1 && b?.hold) b.hold.label = 'Se come una cola que sigue moviéndose';
      if (got < 1) scared(c, o.x, o.y, tick, o.id, 0.6); continue;
    }
    if (hid || (c.s === 'walk' && c.v === FLEE) || (c.s === 'down' && c.next === 'den')) continue;
    const big = o.id !== 'mouse' && w.get(o.e, 'Mover')?.path?.length > 0;
    if (!(foe || (big && d < 1.6)) || !notices(w, c, o, d, env.night)) continue;
    if (!foe && unbothered(c, o.id, tick, rng)) continue;                  // la vaca que pasa todos los días (harmless.js)
    if (!foe && rng() > 0.4 + mindOfC(c).nervous * 0.5) { ignore(c, o.id, tick, 100); continue; }
    if (d > 1.9 && !(c.frozen > tick) && tick - (c.frozen ?? -1e9) > 300) { c.frozen = tick + 60; if (c.s === 'still') c.t = Math.max(c.t, 60); continue; }   // primero se queda dura, a ver si no la vio
    if (c.frozen > tick && d > 1.3) continue;
    scared(c, o.x, o.y, tick, o.id, foe ? 0.4 : 0.1); lizardScare(grid, c, o, tick); tallyMove(grid, 'lagartijaEscapa');
  }
}

// ---- una vez por día ----
function putIn(grid, rng, list, tick, sex, near = null) {
  const taken = new Set(list.filter(c => c.k === 'lizard' && !c.gone).map(c => c.home));
  for (const need of ['home', 'ok']) for (let k = 0; k < 4000; k++) {
    const i = near && k < 2500 ? tileOf(grid, near.x + (rng() - 0.5) * 24, near.y + (rng() - 0.5) * 24) : Math.floor(rng() * grid.w * grid.h); if (i < 0) continue;
    const kind = creviceKind(grid, i); if (kind === 'soil' || kind === 'cleft' || (kind !== 'rock' && k < 1500) || taken.has(i) || !roomy(grid, i)) continue;
    const [x, y] = creviceAt(grid, i); if (rateAt(grid, 'lizard', x, y) !== need || (near && k < 2500 && !lineDry(grid, near.x, near.y, x, y))) continue;
    list.push(newLizard(sex, x, y, rng, { home: i, s: 'den', t: Math.floor(rng() * 120), vf: 0.8 + rng() * 0.15, born: tick - Math.floor((0.5 + rng() * 1.5) * YEAR) })); return true;
  }
  return false;
}
export function initLizards(grid, rng, list, tick) { for (let k = 0, n = startFew(grid, 8); k < n; k++) putIn(grid, rng, list, tick, k % 2 ? 'M' : 'F', k % 2 && list.at(-1)?.k === 'lizard' ? list.at(-1) : null); }
export function lizardDay(grid, rng, list, tick, env, cs) {
  const all = list.filter(c => c.k === 'lizard' && !c.gone); let news = null;
  for (const c of all) if (c.young) { if ((c.vf ?? 0) > 0.3) c.sz = Math.min(1, Math.round(((c.sz ?? 0.35) + 0.65 * DAY / GROW) * 100) / 100); if (c.sz >= 0.95) c.young = false; }
  if (cs.lizTails) { cs.lizTails = cs.lizTails.filter(q => tick - q.at < 0.4 * DAY); if (!cs.lizTails.length) delete cs.lizTails; }
  const N = cs.lizNests ?? [];
  for (const q of N) if (tick - q.at > HATCH) {
    q.gone = true; const n0 = q.n ?? 5, ok = hatchable(rng, 'lizard', n0, coldTile(grid, q.x, q.y) ? 0.9 : 0); count(grid, 'rot', n0 - ok); if (!ok) continue;
    const live = Math.min(ok, 1 + Math.floor(rng() * 1.6 + ok / 8));   // las que pasan los primeros días
    for (let k = 0; k < live; k++) list.push(hatch(newLizard(rng() < 0.5 ? 'M' : 'F', q.x + (k - 1) * 0.12, q.y, rng, { sz: 0.35, young: true, vf: 0.75, born: tick, ...(q.par ? { par: q.par } : {}) }), tick, k));
    tallyMove(grid, 'lagartijaNace'); news ??= 'Salieron lagartijas chiquitas de abajo de la tierra';
  }
  if (N.some(q => q.gone)) cs.lizNests = N.filter(q => !q.gone);
  const F = all.some(c => c.sex === 'F'), M = all.some(c => c.sex === 'M');
  if ((!F || !M) && !cs.lizNests?.length && tick - (cs.lizIn ?? -1e9) > 5 * DAY) { cs.lizIn = tick; let n = 0; for (const sex of !F && !M ? ['F', 'M', 'F', 'M'] : [F ? 'M' : 'F']) if (putIn(grid, rng, list, tick, sex)) n++; if (n) news ??= !F && !M ? 'Llegaron lagartijas: toman sol en las piedras' : 'Llegó otra lagartija'; }
  return news;
}
export function releaseLizard(grid, x, y, rng, tick, swam = '') {
  const near = others(grid, null).filter(c => !c.young), sex = near.filter(c => c.sex === 'F').length < near.filter(c => c.sex === 'M').length ? 'F' : 'M';
  grid.critters.push(newLizard(sex, x + 0.5, y + 0.6, rng, { t: 40, out: 1, born: tick - Math.floor(0.6 * YEAR) }));
  return `Soltaste ${sex === 'F' ? 'una lagartija hembra' : 'una lagartija macho'}: busca una grieta donde vivir y un lugar para tomar sol${swam}`;
}
// Las grietas donde vive alguna, para dibujarlas: [x, y, en qué está].
export const cracksOf = grid => onesOf(grid, 'lizard').filter(c => c.k === 'lizard' && !c.gone && c.home != null).map(c => [...creviceAt(grid, c.home), creviceKind(grid, c.home)]);

// ---- la ficha ----
const WHERE = { rock: 'una grieta al pie de una piedra', bark: 'un hueco entre las raíces de un árbol', bush: 'un hueco bajo una mata', cleft: 'una rajadura de la roca', soil: 'un huequito que cavó en la tierra' };
export function lizardDoing(o) {
  if (o.s === 'eat') return `comiendo ${NAME[o.ate] ?? 'un bicho'}${BITE[o.ate] > 0.2 ? ', a sacudones' : ''}`;
  if (o.s === 'walk') return o.v === FLEE ? '¡corriendo a esconderse!' : goingHome(o) ? 'yéndose de un lugar que no es para lagartijas' : o.mv ? 'yendo hacia otro lugar, con más comida' : { den: 'volviendo a su grieta', nest: 'yendo a ver un hueco para vivir', up: 'yendo a tomar sol', dig: 'buscando dónde enterrar sus huevos' }[o.next] ?? 'corriendo de a tramos: corre, frena y mira';
  return { still: 'quieta, mirando alrededor', den: o.slow ? 'metida en su grieta: en invierno casi no sale' : 'metida en su grieta, con la cabeza asomada', up: 'trepando a tomar sol', down: o.next === 'den' ? '¡bajando a esconderse!' : 'bajando', bask: 'aplastada al sol, calentándose', chase: '¡corriendo atrás de un bicho!', duel: 'midiéndose con otro macho: se para alta e infla la garganta', court: o.sex === 'F' ? 'mirando a un macho que le cabecea' : 'cabeceando para que lo mire una hembra', dig: 'cavando para enterrar sus huevos', nest: 'acomodándose en su grieta' }[o.s] ?? 'mirando alrededor';
}
const tailText = o => ((o.tail ?? 1) < 0.08 ? ' · Perdió la cola: la soltó para escaparse' : o.tail < 1 ? ` · La cola le está volviendo a crecer (${Math.round(o.tail * 100)}%)` : o.cut ? ' · Su cola es nueva, más corta y más gris: la primera la soltó para escaparse' : '');
export function lizardInfo(grid, o) {
  return `<strong>${o.young ? 'Lagartija joven' : 'Lagartija'}</strong>${(o.swim ? (afloatNow(o) ? 'flotando en el agua: descansa un rato y sigue' : 'nadando hacia la orilla') : lizardDoing(o)).replace(/^¡?./, m => m.toUpperCase())} · ${o.home != null ? `Vive en ${WHERE[creviceKind(grid, o.home)]}` : 'Todavía no tiene grieta'}${o.preg != null ? ' · Lleva huevos' : ''}${tailText(o)} · Vive sola. A la mañana toma sol y después caza bichos. Si la agarran, puede soltar la cola y escaparse${o.chill ? ' · Se está helando: si no sale de la nieve, se muere' : warmOf(o) < COLD ? ' · Está fría: hasta calentarse al sol anda lenta' : ''}${o.caught ? ` · Atrapó ${o.caught} ${o.caught === 1 ? 'presa' : 'presas'}` : ''}`;
}
export function lizardThought(o) {
  if (o.swim) return afloatNow(o) ? 'Peso poquito: si me estiro, floto. Descanso y sigo.' : 'Muevo la cola y avanzo. Tiene que haber una orilla.';
  const now = o.cutAt != null && o.s === 'walk' && o.v === FLEE;
  if (now && (o.tail ?? 1) < 0.02) return '¡Que se quede con la cola! Yo me voy.';
  if (o.s === 'walk' && o.v === FLEE) return '¡A la grieta, a la grieta!';
  if (o.s === 'duel') return 'Acá mando yo. Mirá qué garganta.';
  if (o.s === 'court') return o.sex === 'M' ? 'Cabeceo, cabeceo... ¿me vio?' : 'Cabecea bien. Veremos.';
  if (freezing(o)) return heatSay(o);
  if (o.s === 'dig') return 'Acá la tierra está tibia. Los tapo bien y listo.';
  if (o.s === 'chase') return '¡Se movió! Es mío.';
  if (o.s === 'bask') return warmOf(o) < HOT ? 'Bien aplastada, así el sol me pega en todo el lomo.' : 'Qué linda está la piedra. Un ratito más.';
  if (o.s === 'den') return o.slow ? 'Afuera hace frío. Acá se está bien.' : '';
  if (warmOf(o) < COLD) return 'Tengo las patas duras. Necesito sol.';
  if ((o.tail ?? 1) < 0.3) return 'Sin cola pierdo el equilibrio. Ya me va a crecer.';
  return '';
}
