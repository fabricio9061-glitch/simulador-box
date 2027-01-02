// Nutrias marinas: viven en el mar, entre las algas de la costa, sin madriguera. Son otras que las nutrias de siempre (ai/otters.js), que cavan
// su cueva en la orilla y pescan. Cómo son las de verdad, y qué se tomó de ahí:
// · Pasan casi toda la vida flotando panza arriba: así descansan, comen, se peinan, duermen y hacen los tramos cortos, empujándose con las patas
//   de atrás. Cuando van lejos o apuradas se dan vuelta y nadan panza abajo, con la cabeza afuera; la que lleva a la cría encima, no. No tienen grasa: lo que las abriga es el
//   pelo más tupido que existe, y por eso se lo acicalan a cada rato y dan una vuelta en el agua después de comer.
// · Bucean hasta el fondo por erizos y almejas. Guardan la piedra (siempre la misma) y lo que juntan en un pliegue de piel bajo el brazo.
//   Arriba apoyan la piedra en la panza y golpean la almeja hasta abrirla. No todas lo hacen igual: a algunas les gusta la piedra para todo y
//   otras se arreglan con los dientes. Eso, y la comida que prefieren, la cría lo aprende de su madre.
// · También comen cangrejos: lo agarran en el agua, lo aprietan contra el pecho con una mano y con la otra le van arrancando las pinzas y las
//   patas; al final le sacan el caparazón y se comen el cuerpo. Para eso no usan piedra (Calkins 1978, spo.nmfs.noaa.gov). El pescado casi no
//   lo prueban: solo donde faltan los bichos del fondo agarran peces lentos que viven pegados a la arena (acá, el lenguado).
// · Para dormir se envuelven en algas, así la corriente no se las lleva, y se juntan varias. Son de día: comen más al amanecer y al atardecer.
// · El macho a veces le saca la comida a una hembra. La pareja dura unos días y él la agarra de la nariz: a ella le queda la marca.
// · Una sola cría por vez. Va sobre la panza de la madre; cuando ella bucea la deja flotando envuelta en algas. Si hay peligro la agarra y se
//   zambulle con ella. Más grande, la sigue y aprende a bucear.
// · Las cazan la orca y el tiburón, y el águila a la cría que quedó sola. Se salvan metiéndose en lo bajito, entre las algas.
import { whoK } from '../ai/who-scares.js?v=924';
import { bedC } from '../ai/sleep.js';
import { onesOf } from './kinds.js';
import { being } from './being.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { YEAR } from '../core/calendar.js?v=924';
import { burst } from '../core/fx.js';
import { fed } from './vitals.js';
import { onBirth, labor } from './critter-birth.js';
import { scared, attacked, notices, fleeScale, mindOfC, die } from './critter-mind.js';
import { accepts, farFor, grew, ownHours } from '../ai/own-hours.js?v=924';
import { decide } from '../ai/critter-brain.js';
import { breedBlockC } from '../ai/vitality.js';
import { bond } from '../ai/relations.js';
import { ate, taste, mealFrac, idOf } from '../ai/diet.js';
import { learnHunt, huntSkill } from '../ai/learning.js';
import { parSnap } from './pond-life.js';
import { coast } from './steer.js';
import { seaAt, seaBy, goTo, menaces } from './cold-shore.js';
import { seaBed, bedAt, weedAt, seaPath } from './sea-bed.js';
import { clear, swimTo, place } from './sea-swim.js';
import { isShell } from './shellfish.js';
import { crabOut } from './shore-life.js';
import { startFew } from './start-count.js';

const DAY = TICKS_PER_DAY;
const PREGNANT = YEAR / 3, CLING = YEAR / 6, WEAN = 0.46 * YEAR, GROWN = 0.8 * YEAR;   // cuánto lleva la panza, cuándo empieza a bucear con ella, cuándo se arregla sola, cuándo es grande
const WALK = 0.009, CRUISE = 0.021, HASTE = 0.034, DIVE = 0.042, FLEE = 0.058;
const bedTime = (o, env) => ownHours(o, env, 20, 5.8) && !(env.hour > 7 && env.hour < 18) || ownHours(o, env, 10.4, 14.6);       // las de verdad duermen de noche y además al mediodía
const UP = new Set(['float', 'sleep', 'groom', 'crack', 'swim']);         // panza arriba, con lugar para la cría
const FAR = 3;                                                            // a partir de acá se da vuelta y nada panza abajo
export const prone = o => !!o.prone && (o.s === 'swim' || o.s === 'steal' || o.s === 'court');     // panza abajo
const lapUp = m => UP.has(m.s) && !prone(m);                                // tiene la panza para arriba: la cría puede subirse o mamar
export const newSeaOtter = (sex, x, y, rng, extra = {}) => (being({ k: 'seaotter', x, y, z: 0, s: 'float', t: Math.floor(rng() * 200), face: rng() < 0.5 ? -1 : 1, hx: 1, hy: 0, sex, ph: rng() * 6, tx: x, ty: y, sz: 1, tool: Math.round((0.15 + rng() * 0.85) * 100) / 100, ...extra }));
export const seaOtterRoom = grid => { const b = seaBed(grid); return b ? Math.max(4, Math.min(10, Math.round(b.open.length / 60))) : 0; };
const count = (grid, k) => { (grid.eth ??= {})[k] = (grid.eth[k] ?? 0) + 1; };
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const pupOf = (grid, o) => (o.sex === 'F' ? onesOf(grid, 'seaotter').find(c => c.k === 'seaotter' && c.mom === o && !c.gone) ?? null : null);
const others = (grid, o) => onesOf(grid, 'seaotter').filter(c => c !== o && c.k === 'seaotter' && !c.gone && !c.mom);
export const usesStone = o => (o.meal === 'clam' || o.meal === 'urchin') && (o.tool ?? 0.5) > (o.meal === 'clam' ? 0.25 : 0.6);   // el cangrejo y el pescado, con las manos

const restSpot = (grid, rng, o) => { const m = others(grid, o); return place(grid, rng, o, 12, (i, x, y) => { let s = weedAt(grid, x, y) ? 2.5 : 0; for (const c of m) { const d = Math.hypot(c.x - x, c.y - y); s += d < 0.95 ? -6 : d < 3 && UP.has(c.s) ? 1.2 : 0; } return s; }); };   // entre las algas y cerca de las otras, sin encimarse
function go(grid, o, p, then, t = 900) { if (!p) return false; o.s = 'swim'; o.prone = !o.meal && (then === 'hunt' || Math.hypot(p[0] - o.x, p[1] - o.y) > FAR) && pupOf(grid, o)?.s !== 'belly'; [o.tx, o.ty] = p; o.then = then; o.t = t; o.wayTo = null; return true; }
function floatNow(o, t) { o.s = 'float'; o.t = t; o.then = null; o.prey = null; o.with = null; }

// Un cangrejo que se metió al agua. El que quedó en la arena no le sirve: ella no sale a buscarlo.
const crabIn = (grid, c) => c.k === 'crab' && crabOut(c) && c.s !== 'home' && seaAt(grid, c.x, c.y);
const FLAT = 8, CRAB_R = 13;                                                // el lenguado; y hasta dónde vale la pena ir por un cangrejo, que en un rato vuelve a la arena
// Lo que hay para comer cerca: lo que más le gusta y menos hay que nadar (no vale lo que está del otro lado de la tierra). Las enterradas muy hondo no las encuentra.
// Con hambre, y si no quedó nada de eso, busca un pez lento de los que se echan en la arena.
function findFood(grid, o, r) { return pick(grid, o, r, seabed) ?? ((o.vf ?? 1) < 0.5 ? pick(grid, o, (o.vf ?? 1) < 0.25 ? 24 : 14, flatfish) : null); }
const near = (c, o, r) => Math.abs(c.x - o.x) <= r && Math.abs(c.y - o.y) <= r;
const seabed = (grid, o, c, r) => (isShell(c) ? near(c, o, r) && (c.sz ?? 1) >= 0.45 && (c.deep ?? 0) <= 0.85 && seaAt(grid, c.x, c.y) && Math.max(0.2, taste(o, c.k)) * (0.4 + 0.6 * (c.sz ?? 1))
  : gap(c, o) < CRAB_R && crabIn(grid, c) && Math.max(0.2, taste(o, 'crab')) * (c.young ? 0.5 : 1) * (0.5 + huntSkill(o, 'crab', 0.6)));
const flatfish = (grid, o, c, r) => near(c, o, r) && c.k === 'pfish' && c.sp === FLAT && (c.sz ?? 1) >= 0.45 && seaAt(grid, c.x, c.y) && 0.4 + huntSkill(o, 'lenguado', 0.5);
function pick(grid, o, r, worth) {
  const busy = new Set(others(grid, o).map(c => c.prey).filter(Boolean)), seen = [];
  for (const c of grid.critters) {
    if (c.gone || c.aloft || Math.abs(c.x - o.x) > 24 || Math.abs(c.y - o.y) > 24 || busy.has(c) || c.e === o.noGo) continue;
    const good = worth(grid, o, c, r); if (good) seen.push([good, gap(c, o), c]);
  }
  seen.sort((a, b) => (1.5 + a[1]) / a[0] - (1.5 + b[1]) / b[0]); let best = null, bd = 1e9;
  for (const [good, d, c] of seen.slice(0, 5)) {
    const way = clear(grid, o.x, o.y, c.x, c.y) ? d : seaPath(grid, o.x, o.y, c.x, c.y, 2500)?.length ?? 99; if (way > Math.max(r, CRAB_R) * 1.6) continue;
    if ((1.5 + way) / good < bd) { bd = (1.5 + way) / good; best = c; }
  }
  return best;
}
function fetch(grid, o, f, kid) { o.prey = f; if (gap(f, o) > 2.6) { go(grid, o, [f.x, f.y], 'hunt', 2400); return; } o.s = 'dive'; o.t = 420; burst(o.x, o.y, 'splash'); leave(grid, o, kid); }   // hasta ahí, flotando; encima, se zambulle
function think(w, grid, rng, o, tick, env) {
  const kid = pupOf(grid, o), hungry = (o.vf ?? 1) < 0.55, dusk = (env.hour >= 5.5 && env.hour < 9) || (env.hour >= 17 && env.hour < 20.5);
  if (kid && kid.s === 'wait' && gap(kid, o) > 0.7) { go(grid, o, [kid.x, kid.y], 'float'); return; }      // primero, a buscar a su cría
  if (hungry) o.feast = 1; else if ((o.vf ?? 1) > 0.88) o.feast = 0;       // cuando sale a comer, bucea una vez tras otra hasta llenarse
  if (o.feast) { const f = findFood(grid, o, hungry ? 24 : 9); if (f) { fetch(grid, o, f, kid); return; } }
  const mates = others(grid, o), near = mates.reduce((d, c) => Math.min(d, gap(c, o)), 99), food = findFood(grid, o, hungry ? 24 : 10);
  let bride = null, rich = null;
  if (o.sex === 'M' && !o.young) for (const f of mates) {
    if (f.sex !== 'F' || f.young) continue; const d = gap(f, o);
    if (d < 14 && ready(grid, f, tick) && (f.vf ?? 0) > 0.4 && o.no !== f.e && (!bride || farFor(o, f, d) < farFor(o, bride, gap(bride, o)))) bride = f;
    if (d < 5 && f.s === 'crack' && f.meal) rich = f;
  }
  if (!bride && tick > (o.wooed ?? 0)) o.no = null;
  const nap = bedTime(o, env), can = ['Eat', 'Rest', 'Groom', 'Explore', 'Social', ...(bedC(o, nap) ? ['Sleep'] : []), ...(bride ? ['Court'] : []), ...(rich ? ['Steal'] : [])];
  const want = decide(o, tick, rng, {
    can, night: nap, food: food ? 1 : 0, alone: Math.min(1, near / 12), scale: { Explore: 0.8 },
    extra: { ...(bride && tick > (o.wooed ?? 0) ? { Court: 0.5 + mindOfC(o).social * 0.3 } : {}), ...(rich ? { Steal: (1 - (o.vf ?? 1)) * (0.4 + mindOfC(o).bold * 0.7) } : {}) },
    add: { Eat: dusk && (o.vf ?? 1) < 0.85 ? 0.15 : 0, Groom: Math.min(0.5, (tick - (o.combed ?? 0)) / DAY * 1.2), Social: hungry ? -0.6 : 0 },
  });
  if (want === 'Eat') {
    if (food) { fetch(grid, o, food, kid); return; }
    if (wander(grid, rng, o, hungry, tick)) return;                       // acá no queda: se va por la costa a buscar otro lugar
  }
  if (want === 'Court') { o.with = bride; o.s = 'court'; o.prone = false; o.t = 900; return; }
  if (want === 'Steal') { o.with = rich; o.s = 'steal'; o.prone = true; o.t = 260; return; }
  if (want === 'Sleep' || want === 'Rest' || want === 'Social') {
    const then = want === 'Sleep' ? 'sleep' : 'float'; if (weedAt(grid, o.x, o.y) && near > 0.95 && (near < 4 || !mates.length) && bedAt(grid, o.x, o.y) >= 2) { o.s = then; o.t = 500 + Math.floor(rng() * 700); return; }
    if (go(grid, o, restSpot(grid, rng, o), then)) return;
    o.s = then; o.t = 400; return;
  }
  if (want === 'Groom') { o.s = 'groom'; o.t = 160 + Math.floor(rng() * 160); o.combed = tick; return; }
  if (!go(grid, o, place(grid, rng, o, 8, () => (rng() < 0.3 ? 1 : 0)), 'float', 600)) floatNow(o, 200);
}
// Se muda a otro pedazo de costa: si se acuerda de dónde comió bien, para allá; si no, a uno que no conoce.
function wander(grid, rng, o, hungry, tick) {
  const b = seaBed(grid); if (!b?.open.length) return false;
  if (o.wx != null && Math.hypot(o.wx - o.x, o.wy - o.y) < 5) o.wx = o.wy = null;
  if (o.wx != null) return go(grid, o, [o.wx, o.wy], 'float', 3000);
  const fat = hungry && others(grid, o).filter(c => !c.young && c.fedAt > tick - 0.4 * DAY && gap(c, o) < 40).sort((a, b) => gap(a, o) - gap(b, o))[0];
  if (fat && gap(fat, o) > 6) return go(grid, o, [fat.x, fat.y], 'float', 3000);   // va a donde a otra le está yendo bien
  const p = place(grid, rng, o, hungry ? 45 : 14, (i, x, y) => Math.hypot(x - o.x, y - o.y) * 0.16 + (Math.cos(o.ph) * (x - o.x) + Math.sin(o.ph) * (y - o.y)) * 0.05);
  if (hungry && p && Math.hypot(p[0] - o.x, p[1] - o.y) > 14) count(grid, 'marinaSeMuda');
  return go(grid, o, p, 'float', 3000);
}
// ¿Puede quedar preñada? Sin cría, comida y con lugar en la costa.
const ready = (grid, f, tick) => !f.due && !breedBlockC(f) && tick - (f.born ?? 0) > YEAR && tick - (f.bred ?? -1e9) > 0.6 * YEAR && !pupOf(grid, f) && grid.critters.reduce((n, c) => n + (c.k === 'seaotter' && !c.gone ? 1 : 0), 0) < seaOtterRoom(grid) + 2;
// La madre bucea: la cría chica queda flotando, envuelta en algas.
function leave(grid, o, kid) { if (kid && kid.s === 'belly') { kid.s = 'wait'; kid.x = o.x; kid.y = o.y; } }

export function seaOtterStep(w, grid, rng, o, tick, env) {
  if (o.mom?.gone) o.mom = null;
  if (o.s === 'belly' && !o.mom) o.s = 'wait';
  if (o.s === 'belly') { pupStep(grid, rng, o, tick); if (o.s === 'belly') return; }
  if (!seaAt(grid, o.x, o.y)) { ashore(grid, o, tick); return; }
  if (o.s === 'land') { floatNow(o, 60); burst(o.x, o.y, 'splash'); }
  if (o.s !== 'flee' && o.s !== 'belly' && (tick + (o.e ?? 0)) % 10 === 0 && alarm(w, grid, rng, o, tick, env)) return;
  if (o.mom && o.young && pupStep(grid, rng, o, tick)) return;
  if (o.s === 'flee') {
    const r = swimTo(grid, o, o.tx, o.ty, FLEE, 0.16); if (r || --o.t <= 0) { floatNow(o, 120); burst(o.x, o.y, 'splash'); }
    return;
  }
  if (o.s === 'swim') {
    if (o.then === 'hunt' && o.prey && !isShell(o.prey) && (tick + (o.e ?? 0)) % 20 === 0) {   // lo que se mueve no espera: lo sigue, o lo deja si ya se fue
      if (!stillThere(grid, o.prey)) { floatNow(o, 40); return; }
      if (gap(o.prey, o) < 2.4) o.t = 0; else [o.tx, o.ty] = [o.prey.x, o.prey.y];
    }
    if (o.then === 'float' && !o.meal && (o.vf ?? 1) < 0.55 && (tick + (o.e ?? 0)) % 24 === 0) {   // de camino con hambre va mirando el fondo
      const f = findFood(grid, o, 12), kid = f && pupOf(grid, o); if (f && !(kid?.s === 'wait' && gap(kid, o) > 0.7)) { fetch(grid, o, f, kid); return; }
    }
    const r = swimTo(grid, o, o.tx, o.ty, (o.vf ?? 1) < 0.5 ? HASTE : CRUISE); if (!r && --o.t > 0) return;
    if (r === 'lost') { if (o.then === 'hunt' && o.prey) o.noGo = o.prey.e; if (o.wx != null) o.wx = o.wy = null; floatNow(o, 60); return; }
    const then = o.then; o.then = null; if (then === 'hunt' && !stillThere(grid, o.prey)) { floatNow(o, 40); return; } coast(o, (x, y) => seaAt(grid, x, y));
    if (then === 'hunt' && o.prey && !o.prey.gone) { o.s = 'dive'; o.t = 420; burst(o.x, o.y, 'splash'); leave(grid, o, pupOf(grid, o)); return; }
    if (then === 'crack' && o.meal) { o.s = 'crack'; o.t = o.t2 ?? 200; return; }
    o.s = then === 'sleep' ? 'sleep' : 'float'; o.t = then === 'sleep' ? 700 + Math.floor(rng() * 700) : 80 + Math.floor(rng() * 160); return;
  }
  if (o.s === 'dive') { dive(w, grid, rng, o, tick, env); return; }
  if (o.s === 'crack') { crack(grid, rng, o, tick); return; }
  if (o.s === 'court') { court(grid, rng, o, tick); return; }
  if (o.s === 'steal') {
    const f = o.with; if (!f || f.gone || f.s !== 'crack' || !f.meal || --o.t <= 0) { floatNow(o, 60); return; }
    swimTo(grid, o, f.x, f.y, DIVE); if (gap(o, f) > 0.75) return;
    o.meal = f.meal; o.mealSz = f.mealSz; f.meal = null; floatNow(f, 40); o.with = null; o.s = 'crack'; o.t = hits(o); burst(o.x, o.y, 'splash'); count(grid, 'marinaRoba'); f.robbed = tick; return;
  }
  coast(o, (x, y) => seaAt(grid, x, y));                                   // float, sleep, groom
  if (o.due && tick >= o.due && !o.young) { o.due = null; labor(o, tick); return; }
  if (o.s === 'sleep' && bedC(o, bedTime(o, env)) && (o.vf ?? 1) > 0.2 && o.t <= 1) o.t = 300;
  if (--o.t <= 0) think(w, grid, rng, o, tick, env);
}
const stillThere = (grid, c) => !!c && !c.gone && !c.aloft && (c.k === 'crab' ? crabIn(grid, c) : seaAt(grid, c.x, c.y));
// Lo que se escapa: se le arrima por abajo y lo agarra con las dos manos. El cangrejo que la ve sale corriendo a la arena; el lenguado pega un
// tirón y se vuelve a echar un poco más allá.
function grab(w, grid, rng, o, tick, env) {
  const c = o.prey, id = idOf(c), d = gap(c, o), crab = c.k === 'crab', gone = () => { learnHunt(o, id, false); ate(o, id, false); floatNow(o, 60); count(grid, crab ? 'marinaPierdeCangrejo' : 'marinaPierdePez'); };
  if (!seaAt(grid, c.x, c.y)) { gone(); return; }                          // ya pisa la arena: ahí no lo sigue
  if (d < 2 && (tick + (o.e ?? 0)) % 10 === 0 && c.s !== 'home' && c.s !== 'flee' && rng() < 0.22 && notices(w, c, { x: o.x, y: o.y, k: 'seaotter', noise: 0.2 }, d, env.night)) bolt(c, o, tick);
  if (d > 0.35) { if (swimTo(grid, o, c.x, c.y, DIVE, 0.16) === 'lost') { o.noGo = c.e; floatNow(o, 60); } return; }
  if (rng() > Math.max(0.35, Math.min(0.9, huntSkill(o, id, crab ? 0.7 : 0.55)))) { attacked(c, o.x, o.y, tick, 'seaotter'); bolt(c, o, tick); if (crab) gone(); else if ((o.miss = (o.miss ?? 0) + 1) > 2) { o.miss = 0; gone(); } return; }
  o.miss = 0; learnHunt(o, id, true); o.meal = id; o.mealSz = (c.sz ?? 1) * (crab && c.young ? 0.5 : 1); die(c, 'nutria marina'); o.prey = null; o.ex = o.x; o.ey = o.y; o.t2 = hits(o); o.t = 300;
}
function bolt(c, o, tick) {
  scared(c, o.x, o.y, tick, 'seaotter', 0.5); c.prey = null;
  if (c.k === 'crab') { c.s = 'home'; c.v = 0.06; return; }
  const a = Math.atan2(c.y - o.y, c.x - o.x); c.s = 'flee'; c.bury = 0; c.t = 40; c.tx = c.x + Math.cos(a) * 1.8; c.ty = c.y + Math.sin(a) * 1.8;
}
// Baja derecho hacia lo que vio; escarba si está enterrada; levanta una piedra del fondo si todavía no tiene la suya.
function dive(w, grid, rng, o, tick, env) {
  const c = o.prey;
  if (o.meal) { const kid = pupOf(grid, o); if (kid?.s === 'wait' && gap(kid, o) > 0.6) { if (swimTo(grid, o, kid.x, kid.y, DIVE) || --o.t <= 0) { o.s = 'crack'; o.t = o.t2; } return; } if (--o.t > 0 && bedAt(grid, o.x, o.y) < 2) { if (!o.up) { const p = place(grid, rng, o, 5, () => 0); if (p) o.up = p; else o.up = [o.x, o.y]; } if (!swimTo(grid, o, o.up[0], o.up[1], DIVE)) return; } o.up = null; o.s = 'crack'; o.t = o.t2; burst(o.x, o.y, 'splash'); return; }   // sube con la comida bajo el brazo
  if (!c || c.gone || --o.t <= 0) { floatNow(o, 60); return; }
  if (!isShell(c)) { grab(w, grid, rng, o, tick, env); return; }
  if (gap(c, o) > 0.3) { if (swimTo(grid, o, c.x, c.y, DIVE, 0.14) === 'lost') { o.noGo = c.e; floatNow(o, 60); } o.dig = 0; return; }   // no hay por dónde: busca otro
  if (!o.dig) o.dig = 1;
  if (++o.dig < (c.k === 'clam' ? 40 + (c.deep ?? 0) * 90 : 26)) return;
  o.dig = 0; if (c.k === 'clam' && rng() < 0.15 + (c.deep ?? 0) * 0.4) { floatNow(o, 40); ate(o, 'clam', false); c.deep = 1; count(grid, 'marinaFalla'); return; }   // se enterró demasiado
  o.meal = c.k; o.mealSz = c.sz ?? 1; die(c, 'nutria marina'); o.prey = null; o.wx = o.ex = c.x; o.wy = o.ey = c.y;
  if (!o.stone && (o.tool ?? 0.5) > 0.25) { o.stone = 1 + Math.floor(rng() * 3); count(grid, 'marinaPiedra'); }     // la guarda: va a usar siempre la misma
  o.t2 = hits(o); o.t = 300;
}
const hits = o => Math.round((o.meal === 'crab' ? 300 : o.meal === 'lenguado' ? 280 : o.meal === 'clam' ? (usesStone(o) ? 170 : 300) : usesStone(o) ? 130 : 190) * (0.6 + 0.4 * (o.mealSz ?? 1)) * (o.young ? 1.5 : 1));   // con piedra, más rápido
function crack(grid, rng, o, tick) {
  if (!o.meal) { floatNow(o, 60); return; }
  coast(o, (x, y) => seaAt(grid, x, y)); o.full ??= o.t;
  o.open = o.t < o.full * (o.meal === 'crab' ? 0.3 : 0.4); o.left = Math.ceil(o.t / o.full * 10) / 10;                                           // ya la abrió: come lo de adentro
  if (--o.t > 0) return;
  const mf = mealFrac('seaotter', o.meal, o.mealSz ?? 1), kid = pupOf(grid, o), share = kid && tick - (kid.born ?? 0) > YEAR / 12 && gap(kid, o) < 1.6;
  fed(o, share ? mf * 0.75 : mf); ate(o, o.meal, true, mf); if (share) { fed(kid, mf * 0.4); ate(kid, o.meal, true, mf * 0.4); }
  count(grid, o.meal === 'crab' ? 'marinaCangrejo' : o.meal === 'lenguado' ? 'marinaPez' : usesStone(o) ? 'marinaConPiedra' : 'marinaSinPiedra'); o.fedAt = tick; o.meal = null; o.full = null; o.open = false;
  o.s = 'groom'; o.t = 90; o.combed = tick;                              // da una vuelta para sacarse los restos del pelo
}
function court(grid, rng, o, tick) {
  if (o.sex === 'F') { if (--o.t <= 0) floatNow(o, 200); return; }
  const f = o.with; if (!f || f.gone || --o.t <= 0 || !ready(grid, f, tick) || f.s === 'flee') { floatNow(o, 100); o.wooed = tick + 0.5 * DAY; return; }
  if (gap(f, o) > 0.7) { if (gap(f, o) > 2) o.prone = true; swimTo(grid, o, f.x, f.y, CRUISE * 1.4); o.near = 0; return; }
  o.prone = false;
  if (!UP.has(f.s) && f.s !== 'court') return;
  if (f.s !== 'court') { f.s = 'court'; f.prone = false; f.t = 260; f.meal = null; f.prey = null; }
  o.near = (o.near ?? 0) + 1; if (o.near < 220) return;
  if (!accepts(f, o, tick, Math.max((f.born ?? 0) + YEAR, (f.bred ?? -1e9) + 0.6 * YEAR))) { o.near = 0; o.no = f.e; o.wooed = tick + 0.3 * DAY; floatNow(o, 100); floatNow(f, 60); count(grid, 'marinaNoQuiso'); return; }   // no le gustó: sigue en lo suyo
  o.near = 0; f.due = tick + PREGNANT; f.bred = tick; f.nose = 1; f.sire = o.e ?? -1; f.sireMi = o.mi ? [...o.mi] : null; bond(f, o, tick); o.wooed = tick + 2 * DAY; floatNow(o, 200); floatNow(f, 200); count(grid, 'marinaPareja');
}
onBirth('seaotter', (grid, rng, o, tick) => {
  const mom = parSnap(o), dad = o.sireMi ? { e: o.sire, mi: o.sireMi, gen: o.gen ?? 0 } : mom; o.sireMi = null;
  const c = newSeaOtter(rng() < 0.5 ? 'M' : 'F', o.x, o.y, rng, { s: 'belly', young: true, mom: o, born: tick, sz: 0.4, vf: 0.8, tool: Math.max(0, Math.min(1, (o.tool ?? 0.5) + (rng() - 0.5) * 0.2)), taste: o.taste ? JSON.parse(JSON.stringify(o.taste)) : undefined, ...(mom ? { par: [mom, dad] } : {}) });
  grid.critters.push(c); count(grid, 'marinaNace'); return c;
}, (grid, rng, o, tick, env) => { o.s = 'groom'; o.t = 300; env.news?.('Nació una nutria marina: la madre la lleva sobre la panza'); });
// La cría. true: ya está, no hace nada más.
function pupStep(grid, rng, o, tick) {
  const m = o.mom, age = tick - (o.born ?? tick), d = gap(o, m);
  if (age > WEAN) { o.mom = null; if (o.s === 'belly' || o.s === 'wait') floatNow(o, 60); return false; }
  if (o.s === 'flee' && d > 1.2) return false;
  if (d < 1 && lapUp(m) && (o.vf ?? 1) < 0.9 && (m.vf ?? 1) > 0.15 && tick % 20 === 0) { fed(o, 0.02); m.vf -= 0.0012; }   // mama
  if (o.s === 'belly') {
    if (m.s === 'dive' || m.s === 'court' || m.s === 'land') { o.s = 'wait'; return true; }
    o.x = m.x; o.y = m.y; o.hx = m.hx; o.hy = m.hy; o.face = m.face; o.z = m.z ?? 0; return true;
  }
  if (age < CLING) { if (lapUp(m) && d < 0.8) { o.s = 'belly'; return true; } if (o.s !== 'wait') { o.s = 'wait'; o.meal = null; o.prey = null; } coast(o, (x, y) => seaAt(grid, x, y)); return true; }
  // más grande: anda cerca, en lo suyo; la alcanza si se aleja, se zambulle cuando ella bucea y, cansada, se vuelve a subir
  if ((env0.night || (o.ve ?? 1) < 0.35) && lapUp(m) && d < 0.8 && (o.sz ?? 1) < 0.62) { o.s = 'belly'; return true; }
  if (o.s === 'crack' || (o.s === 'dive' && o.meal)) return false;
  const far = d > 2.6 || (env0.night && d > 0.7); o.prey = null;
  if (--o.t <= 0 || (far && o.then !== 'mom')) {
    const down = m.s === 'dive' && rng() < 0.6, a = rng() * 6.283, r = far ? 0.6 : 0.8 + rng() * 1.2, x = m.x + Math.cos(a) * r, y = m.y + Math.sin(a) * r, ok = seaAt(grid, x, y);
    if (far || down || rng() < 0.4) { o.s = down && !far ? 'dive' : 'swim'; o.then = far ? 'mom' : 'float'; o.prone = far; [o.tx, o.ty] = ok ? [x, y] : [m.x, m.y]; o.t = 160; } else { o.s = rng() < 0.4 ? 'groom' : 'float'; o.then = null; o.t = 100 + Math.floor(rng() * 200); }
  }
  if (o.s === 'swim' || o.s === 'dive') { if (swimTo(grid, o, o.tx, o.ty, o.s === 'dive' ? DIVE * 0.7 : CRUISE * (far ? 1.6 : 1))) { o.s = 'float'; o.then = null; o.t = 60 + Math.floor(rng() * 160); } } else coast(o, (a, b) => seaAt(grid, a, b));
  return true;
}
const env0 = { night: false };
export const seaOtterTick = env => { env0.night = env.night; };
// En tierra (la soltaron ahí, o se fue el agua): camina torpe hasta el mar.
function ashore(grid, o, tick) {
  if (o.s !== 'land') { o.s = 'land'; o.t = 0; o.prey = null; o.with = null; o.meal = null; o.full = null; o.way = null; }
  if (--o.t <= 0) {
    o.t = 600; const p = seaBy(grid, o.x, o.y, 6);
    if (p) [o.tx, o.ty] = p; else { const b = seaBed(grid); let bd = 1e9; for (const i of b?.tiles ?? []) { const x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.5, d = Math.hypot(x - o.x, y - o.y); if (d < bd) { bd = d; o.tx = x; o.ty = y; } } }
  }
  goTo(grid, o, o.tx, o.ty, WALK * (o.young ? 0.7 : 1), CRUISE);
}
function alarm(w, grid, rng, o, tick, env) {
  for (const m of menaces(w, grid, tick)) {
    const d = gap(m, o); if (m.wet ? d > 7 : d > 3 || m.k === 'fox') continue;
    if (d > (m.wet ? 5 : 2) * fleeScale(o, tick) * whoK(o, m, tick) || !notices(w, o, m, d, env.night)) continue;
    seaOtterScare(grid, rng, o, m, tick); return true;
  }
  return false;
}
export function seaOtterScare(grid, rng, o, from, tick) {
  scared(o, from.x, from.y, tick, from.k ?? null, 0.5);
  if (o.s === 'land' || o.s === 'belly' || (o.mom && o.s === 'wait')) return;    // la chiquita no sabe bucear: grita y espera
  const kid = pupOf(grid, o); if (kid && gap(kid, o) < 1.2 && tick - (kid.born ?? 0) < CLING) kid.s = 'belly';   // la agarra y se zambulle con ella
  const sea = from.k === 'orca' || from.k === 'shark';
  const p = place(grid, rng, o, 10, (i, x, y, b) => { const his = Math.hypot(x - from.x, y - from.y), mine = Math.hypot(x - o.x, y - o.y); return Math.min(6, his) - (his < mine ? 5 : 0) + (sea ? (b.far[i] <= 2 ? 2 : 0) + (weedAt(grid, x, y) ? 2 : 0) : b.far[i]); });   // del tiburón y la orca, a lo bajito entre las algas; de la gente, mar adentro
  Object.assign(o, { s: 'flee', t: 220, prey: null, with: null, meal: null, full: null, wayTo: null }); if (p) [o.tx, o.ty] = p; burst(o.x, o.y, 'splash');
}

// ---- una vez por día ----
export function seaOtterDay(grid, rng, list, tick, cs) {
  const all = list.filter(c => c.k === 'seaotter' && !c.gone); let news = cs.marinaNews ?? null; cs.marinaNews = null;
  for (const c of all) if (c.young) { c.sz = Math.min(1, (c.sz ?? 0.4) + grew(c, 0.4, GROWN)); if (c.sz >= 0.99) { c.young = false; c.sz = 1; } }
  const b = seaBed(grid), F = all.some(c => c.sex === 'F' && !c.due), M = all.some(c => c.sex === 'M');
  if (b && b.open.length > 60 && (!F || !M) && !all.some(c => c.due) && tick - (cs.marinaIn ?? -1e9) > 6 * DAY) {
    cs.marinaIn = tick; putIn(grid, rng, list, tick, !F && !M ? 4 : 1, !F && !M ? null : F ? 'M' : 'F'); news ??= 'Llegaron nutrias marinas nadando por la costa';
  }
  return news;
}
function putIn(grid, rng, list, tick, n, sex = null) {
  const b = seaBed(grid); let c0 = null;
  for (let q = 0; q < 80 && !c0; q++) { const i = b.open[Math.floor(rng() * b.open.length)], x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.5; if (q > 60 || (weedAt(grid, x, y) && list.filter(c => isShell(c) && Math.hypot(c.x - x, c.y - y) < 12).length > 3)) c0 = { x, y, ph: 0 }; }
  const out = [];
  for (let k = 0; k < n; k++) {
    const p = place(grid, rng, c0, 7, (i, x, y) => (out.some(o => Math.hypot(o.x - x, o.y - y) < 1) ? -9 : weedAt(grid, x, y) ? 1 : 0)) ?? [c0.x, c0.y];
    const o = newSeaOtter(sex ?? (k % 2 ? 'M' : 'F'), p[0], p[1], rng, { born: tick - Math.floor((1.5 + rng() * 5) * YEAR), stone: rng() < 0.5 ? 1 + Math.floor(rng() * 3) : 0 }); out.push(o); list.push(o);
  }
  return out;
}
export function initSeaOtters(grid, rng, list, tick) {
  const b = seaBed(grid); if (!b || b.open.length < 60) return;
  const out = putIn(grid, rng, list, tick, startFew(grid, Math.max(4, Math.round(seaOtterRoom(grid) * 0.7)))), f = out.filter(o => o.sex === 'F');
  if (f[0]) { f[0].nose = 1; f[0].bred = tick - PREGNANT; list.push(newSeaOtter(rng() < 0.5 ? 'M' : 'F', f[0].x, f[0].y, rng, { s: 'belly', young: true, mom: f[0], born: tick - Math.floor(YEAR / 48), sz: 0.41, vf: 0.8, tool: f[0].tool, first: 1 })); }   // una ya tiene cría
  if (f[1]) { f[1].nose = 1; f[1].bred = tick - Math.floor(YEAR / 24); f[1].due = tick + Math.floor((2 + rng() * 4) / 24 * YEAR); }     // y otra viene en camino
}
export function releaseSeaOtter(grid, x, y, rng, tick) {
  if (!grid.lakes?.some(L => L.sea)) return 'Las nutrias marinas viven en el mar: en este mapa no hay mar';
  const near = onesOf(grid, 'seaotter').filter(c => c.k === 'seaotter' && !c.gone && !c.young), sex = near.filter(c => c.sex === 'F').length <= near.filter(c => c.sex === 'M').length ? 'F' : 'M';
  const o = newSeaOtter(sex, x + 0.5, y + 0.5, rng, { vf: 0.7, t: 60, born: tick - Math.floor((1.5 + rng() * 3) * YEAR), out: 1 }), wet = seaAt(grid, o.x, o.y); if (!wet) { o.s = 'land'; o.t = 0; } grid.critters.push(o);
  return wet ? 'Una nutria marina: flota panza arriba, bucea por erizos y almejas y duerme entre las algas' : 'Una nutria marina: en tierra es torpe, va caminando a buscar el mar';
}
// ---- la ficha ----
const THING = { urchin: 'un erizo de mar', clam: 'una almeja', crab: 'un cangrejo', lenguado: 'un lenguado' };
export function seaOtterDoing(c, tick = 0) {
  if (c.s === 'belly') return 'sobre la panza de su madre';
  if (c.s === 'wait') return c.mom ? 'flotando envuelta en algas, esperando a que su madre suba' : 'sola, flotando y llamando a su madre';
  if (c.s === 'crack' && c.meal === 'crab' && !c.open) return 'flotando panza arriba, arrancándole las patas a un cangrejo de a una';
  if (c.s === 'crack') return c.open || c.meal === 'lenguado' ? `flotando panza arriba, comiéndose ${THING[c.meal]}` : usesStone(c) ? `golpeando ${THING[c.meal]} contra la piedra que apoyó en la panza` : `abriendo ${THING[c.meal]} con los dientes y las manos`;
  if (c.s === 'dive') return c.meal ? 'subiendo con la comida bajo el brazo' : c.prey?.k === 'crab' ? 'buceando atrás de un cangrejo que se metió al agua' : c.prey?.k === 'pfish' ? 'buceando atrás de un lenguado: no encontró erizos ni almejas' : c.dig ? (c.prey?.k === 'clam' ? 'escarbando la arena del fondo para sacar una almeja' : 'despegando un erizo del fondo') : c.mom ? 'aprendiendo a bucear cerca de su madre' : 'buceando hacia el fondo';
  return { float: 'flotando panza arriba', sleep: 'durmiendo panza arriba, envuelta en algas para que no se la lleve la corriente', groom: 'peinándose el pelo, que es lo que la abriga', swim: prone(c) ? (c.then === 'mom' ? 'nadando panza abajo para alcanzar a su madre' : c.then === 'hunt' ? 'nadando panza abajo hacia la comida que vio' : 'nadando panza abajo, que así va más lejos') : 'nadando despacio panza arriba', court: 'dando vueltas en el agua con su pareja', steal: 'yendo a sacarle la comida a otra', flee: '¡escapando bajo el agua!', land: 'caminando torpe hacia el mar' }[c.s] ?? 'en el mar';
}
export function seaOtterThought(c, tick) {
  if (c.s === 'belly') return 'Calentita y seca, arriba de mamá.';
  if (c.s === 'wait') return c.mom ? 'Mamá bajó. Me quedo quieta en las algas, que ya vuelve.' : '¿Mamá? ¿Dónde estás?';
  if (tick - (c.robbed ?? -1e9) < 400) return '¡Era mía! Me la sacó de las manos.';
  if (c.s === 'crack' && c.meal === 'crab') return c.open ? 'Y ahora lo mejor: lo de adentro.' : 'Primero las pinzas, así no me pellizca. Después, pata por pata.';
  if (c.s === 'crack' && c.meal === 'lenguado') return 'No es una almeja, pero llena la panza.';
  if (c.s === 'crack') return c.open ? 'Qué rica. Esto bien valía la buceada.' : usesStone(c) ? 'Un golpe más y se abre. Esta piedra es la mejor que encontré.' : 'Para esto no necesito piedra: tengo buenos dientes.';
  if (c.s === 'sleep') return 'Me enrosqué un alga: así amanezco donde me dormí.';
  if (c.s === 'groom') return 'Pelo bien peinado, pelo que abriga.';
  if (c.s === 'dive') return c.prey?.k === 'clam' ? 'Hay dos tubitos en la arena: ahí abajo hay una almeja.' : c.prey?.k === 'crab' ? 'Un cangrejo en el agua. Que no me vea llegar.' : c.prey?.k === 'pfish' ? 'Ese pedazo de arena tiene ojos.' : '';
  if (c.s === 'flee') return '¡A lo bajito, entre las algas!';
  return c.due ? 'Dentro de poco voy a tener una cría.' : '';
}
export const seaOtterInfo = (grid, c) => `<strong>${c.young ? (c.mom ? 'Cría de nutria marina' : 'Nutria marina joven') : 'Nutria marina'}</strong>${seaOtterDoing(c, grid.tickNow ?? 0)} · ${c.young && c.mom ? 'Su madre le da de mamar, la lleva sobre la panza y le enseña a bucear y a abrir la comida. ' : c.stone ? `Guarda su piedra bajo el brazo y usa siempre la misma${(c.tool ?? 0.5) > 0.6 ? '. Le gusta usarla para todo' : ', pero solo con las almejas'}. ` : (c.tool ?? 0.5) <= 0.25 ? 'No usa piedra: abre todo con los dientes. ' : ''}${c.nose && !c.young ? 'Tiene la nariz marcada: se la muerde el macho cuando están en pareja. ' : ''}Vive en el mar entre las algas, sin madriguera. Come erizos de mar, almejas y los cangrejos que se meten al agua; si le faltan, pesca algún lenguado. Duerme envuelta en algas y se peina todo el día porque la abriga el pelo. Tiene una cría por vez. La cazan la orca y el tiburón, y el águila se lleva a la cría que quedó sola`;
