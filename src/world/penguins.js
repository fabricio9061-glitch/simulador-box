// Pingüinos: una colonia en la costa fría, con nidos de piedritas. Cómo son los de verdad (el papúa), y qué se tomó de ahí:
// · Hacen el nido con piedras que juntan de a una. Regalarle una a la pareja es parte del cortejo, y también se las roban al vecino.
// · Ponen dos huevos y los empollan por turnos: uno se queda echado y el otro se va a pescar; cuando vuelve lleno, cambian.
// · A los pichones, grises y de plumón, los cuida uno de los padres. Más grandes se juntan entre todos en una guardería, y los dos padres
//   salen a pescar. El que llega les da de comer de lo que trae en el buche.
// · Pescan de día, cerca de la costa: peces chicos y krill. De noche duermen juntos. En la nieve, para ir más rápido, se tiran de panza.
// · En el agua los cazan las orcas y los tiburones: toman velocidad y saltan arriba de un iceberg. Antes de volver a tirarse miran un buen rato.
// Los de verdad y los osos polares viven en polos opuestos y nunca se ven; en esta isla sí.
import { whoK } from '../ai/who-scares.js?v=917';
import { bedC } from '../ai/sleep.js';
import { onesOf } from './kinds.js';
import { being } from './being.js';
import { hatch } from './hatching.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { YEAR } from '../core/calendar.js?v=917';
import { burst } from '../core/fx.js';
import { fed } from './vitals.js';
import { frostTile } from './frost.js';
import { isleTile } from './ice-isle.js';
import { scared, notices, fleeScale, mindOfC } from './critter-mind.js';
import { decide } from '../ai/critter-brain.js';
import { ready, letsGo, adultAt, kin, taste, snap } from '../ai/growing.js';
import { dangerAt } from '../ai/mind.js';
import { bond } from '../ai/relations.js';
import { coldShore, seaAt, amble, goTo, swimSpot, landingNear, seaBy, catchNear, chaseFish, searchSpot, diveTo, menaces, iceNear, iceOf, refuge, lurking, hopStep, surfacing, setOut, voyage, sideOf, tripLabel, spotLeopard, hidden, doubts, ENOUGH } from './cold-shore.js';
import { startFew } from './start-count.js';
import { spoil, cracks, leaveEgg } from './egg-fate.js';

const DAY = TICKS_PER_DAY;
const HATCH = 2.1 * DAY, GUARD = 1.4 * DAY, FLEDGE = 5 * DAY, CHILL = 0.35 * DAY;   // los huevos nacen, los dejan en la guardería, van al mar; cuánto aguantan sin nadie encima
const WALK = 0.013, SLIDE = 0.03, CRUISE = 0.036, HUNT = 0.06, STONES = 9;
const FISHING = { v: HUNT, reach: 0.4, odds: 0.45, cause: 'pingüino', kg: 0.6 };
export const newPenguin = (sex, x, y, rng, extra = {}) => (being({ k: 'penguin', x, y, z: 0, s: 'stand', t: Math.floor(rng() * 200), face: rng() < 0.5 ? -1 : 1, hx: 1, hy: 0, sex, ph: rng() * 6, tx: x, ty: y, ...extra }));
export const penguinRoom = grid => { const c = coldShore(grid); return Math.max(6, Math.min(24, Math.round((c.land.length + c.back.length) / 9))); };
const nests = cs => (cs.penguinNests ??= []);
export const nestOf = (cs, o) => (o.nid == null ? null : nests(cs).find(n => n.id === o.nid) ?? null);
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// El lugar de la colonia: donde hay más orilla fría junta, mejor con nieve. Se elige una vez; si lo pierden (casas, agua), otro.
function colony(grid, cs) {
  const { land, back, v } = coldShore(grid), C = cs.penguinHome, all = [...land, ...back], count = (x, y) => { let n = 0; for (const i of all) if (Math.hypot(i % grid.w - x, ((i / grid.w) | 0) - y) < 4.5) n += isleTile(grid.map, i) ? 2 : frostTile(grid, i) ? 1.4 : 1; return n; };
  if (C && cs.penguinFor === v) return C;
  cs.penguinFor = v;
  if (C && count(C.x, C.y) >= 6) return C;
  let best = null, top = 5;
  for (const i of back.length ? back : land) { const x = i % grid.w, y = (i / grid.w) | 0, n = count(x, y); if (n > top) { top = n; best = { x: x + 0.5, y: y + 0.5 }; } }
  return (cs.penguinHome = best);
}
const free = (grid, x, y) => { const X = Math.floor(x), Y = Math.floor(y), i = Y * grid.w + X; return grid.inside(X, Y) && grid.passable(X, Y, false) && !grid.built[i] && !grid.tree[i] && !grid.blocked?.[i] && !seaAt(grid, x, y); };
function spotIn(grid, rng, C, r, ok = () => true) {
  for (let k = 0; k < 40; k++) { const a = rng() * Math.PI * 2, d = r * Math.sqrt(rng()), x = C.x + Math.cos(a) * d, y = C.y + Math.sin(a) * d; if (free(grid, x, y) && ok(x, y)) return [x, y]; }
  return null;
}
const mateHome = (o, N) => o.mate && !o.mate.gone && o.mate.nid === o.nid && !!N && gap(o.mate, N) < 1 && (o.mate.s === 'sit' || o.mate.s === 'stand' || o.mate.s === 'sleep');
const kidsOf = (grid, N) => onesOf(grid, 'penguin').filter(c => c.k === 'penguin' && c.young && !c.gone && c.nid === N.id);

export function penguinStep(w, grid, rng, o, tick, env) {
  hopStep(grid, o, 0.55); if (surfacing(grid, o, CRUISE)) return;
  const cs = grid.critterState, wet = !!o.under || seaAt(grid, o.x, o.y), N = nestOf(cs, o);
  o.slide = false;
  if ((tick + (o.e ?? 0)) % 10 === 0 && o.s !== 'flee' && alarm(w, grid, rng, o, tick, env, wet)) return;
  if (o.s === 'flee') {
    if (goTo(grid, o, o.tx, o.ty, 0.034, HUNT) || --o.t <= 0) { o.s = seaAt(grid, o.x, o.y) ? 'swim' : 'stand'; o.t = 40; if (o.safe && iceOf(grid, o)) { o.t = 200 + Math.floor(rng() * 160); (grid.eth ??= {}).pinguinoSalvado = (grid.eth.pinguinoSalvado ?? 0) + 1; } o.safe = false; o.tx = o.x; o.ty = o.y; }
    o.slide = !wet && frostTile(grid, Math.floor(o.y) * grid.w + Math.floor(o.x)); return;
  }
  if ((tick + (o.e ?? 0)) % LIFE === 0) { lifeStep(grid, rng, o, N, tick, env, cs); if (o.s === 'sit' && !N) o.s = 'stand'; }
  if (o.young && !o.sea) { chickStep(grid, rng, o, N, tick, env, cs); return; }
  if (wet || o.s === 'swim') { atSea(grid, rng, o, N, tick, env, cs, wet); return; }
  if (o.s === 'sit') { brood(grid, rng, o, N, tick, env); return; }
  if (o.s === 'walk') {
    const d = Math.hypot(o.tx - o.x, o.ty - o.y), snow = frostTile(grid, Math.floor(o.y) * grid.w + Math.floor(o.x));
    o.slide = snow && d > 1.2 && (o.go === 'sea' || o.go === 'home') && !o.stone;
    const r = goTo(grid, o, o.tx, o.ty, o.slide ? SLIDE : WALK, CRUISE);
    if (r === 'lost' || --o.t <= 0) { o.s = 'stand'; o.go = null; o.t = 60; } else if (r) arrive(grid, rng, o, N, tick, cs);
    return;
  }
  if (o.s === 'feed') { if (--o.t <= 0) { o.s = 'stand'; o.t = 40; } return; }
  if (--o.t > 0) return;
  think(grid, rng, o, N, tick, env, cs);
}
const walk = (o, x, y, go, t = 1600) => { o.s = 'walk'; o.tx = x; o.ty = y; o.go = go; o.t = t; };
function toSea(grid, rng, o) {
  const tick = grid.tickNow ?? 0, by = q => q && dangerAt(o, q[0], q[1], tick) < 0.2 ? q : null, alt = () => { const l = landingNear(grid, rng, o, 11, (i, x, y) => -dangerAt(o, x, y, tick) * 14); return l && seaBy(grid, l.x, l.y, 3); };   // por donde la vio no: entra por otro lado
  const p = by(seaBy(grid, o.x, o.y, 5)) ?? alt() ?? seaBy(grid, o.x, o.y, 5) ?? (() => { const l = landingNear(grid, rng, o, 99); return l && [l.x, l.y]; })();
  if (!p) { o.s = 'stand'; o.t = 200; return; }
  walk(o, p[0], p[1], 'sea');
}
// Qué hace ahora, parado en la colonia.
function think(grid, rng, o, N, tick, env, cs) {
  const berg = iceOf(grid, o);
  if (berg && (lurking(null, grid, o, tick) || doubts(o, tick) || rng() < 0.45 && (o.vf ?? 1) > 0.3)) { o.s = 'stand'; o.t = 120 + Math.floor(rng() * 160); if (rng() < 0.4) o.face = -(o.face ?? 1); return; }   // arriba del hielo: mira el agua antes de tirarse
  const C = colony(grid, cs), hunger = o.vf ?? 1, season = nesting(o, tick), calls = N && o.sex === 'M' && !o.mate && season && !env.night && gap(o, N) < 1.2;
  if (N && gap(o, N) < 1.2) {
    const kids = kidsOf(grid, N), small = kids.some(c => tick - (c.born ?? 0) < GUARD);
    const hungryKid = hunger > 0.4 && kids.find(c => (c.vf ?? 1) < 0.75);
    if (hungryKid && gap(o, hungryKid) < 1.6) { regurgitate(o, hungryKid, tick); return; }
    if ((N.eggs > 0 || small) && !(o.mate?.s === 'sit' && mateHome(o, N))) { sit(o, N); return; }        // hay algo que cuidar y no hay nadie encima
  }
  const kid = N && hunger > 0.4 ? kidsOf(grid, N).find(c => (c.vf ?? 1) < 0.7) : null;
  if (kid) { walk(o, kid.x + 0.35 * (o.x < kid.x ? -1 : 1), kid.y, 'feed'); return; }
  const stones = N && season && !N.eggs && N.st < STONES && hunger > 0.7;   // con hambre, primero a pescar
  const want = decide(o, tick, rng, { can: ['Eat', 'Rest', 'Sleep', 'Groom', 'Social', ...(stones ? ['Forage'] : []), ...(calls ? ['Court'] : [])], night: env.night, food: env.night ? 0 : 0.6, alone: 0.5,
    extra: { ...(env.night && hunger > 0.15 ? { Eat: 0 } : {}), ...(stones ? { Forage: env.night ? 0 : 0.55 } : {}), ...(calls ? { Court: 0.5 + mindOfC(o).bold * 0.15 } : {}) } });
  if (want === 'Eat' && doubts(o, tick)) { o.s = 'stand'; o.t = 90 + Math.floor(rng() * 160); if (rng() < 0.4) o.face = -(o.face ?? 1); return; }   // vio a la foca leopardo: mira y no se tira todavía
  if (want === 'Eat') { toSea(grid, rng, o); return; }
  if (want === 'Forage') { gather(grid, rng, o, N, cs, C); return; }
  if (want === 'Court') { o.squawk = tick + 80; o.s = 'stand'; o.t = 160 + Math.floor(rng() * 160); if (rng() < 0.4) o.face = -(o.face ?? 1); return; }   // llama, parado en su nido
  if (want === 'Sleep') { o.s = 'sleep'; o.t = 500 + Math.floor(rng() * 500); return; }
  if (N && gap(o, N) > 0.8 && (N.eggs > 0 || env.night || season)) { walk(o, N.x + (o.sex === 'F' ? -0.42 : 0.42), N.y + 0.05, 'home'); return; }
  if (C && (gap(o, C) > 4 || (want === 'Social' && rng() < 0.6))) { const p = spotIn(grid, rng, C, 2.8, (x, y) => !onesOf(grid, 'penguin').some(c => c !== o && c.k === 'penguin' && !c.gone && Math.hypot(c.x - x, c.y - y) < 0.4)); if (p) { walk(o, p[0], p[1], 'home'); return; } }
  o.s = 'stand'; o.t = 90 + Math.floor(rng() * 260); if (rng() < 0.3) o.face = -(o.face ?? 1);
}
// La piedrita: del suelo de alrededor o, si es de los que se animan, del nido de un vecino distraído.
function gather(grid, rng, o, N, cs, C) {
  const m = mindOfC(o);
  if (m.bold > 0.55 && m.social < 0.6 && rng() < 0.4) {
    const v = nests(cs).filter(n => n !== N && n.st > 2 && gap(n, N) < 6)[0]; if (v) { walk(o, v.x + 0.35, v.y + 0.05, 'steal'); o.from = v.id; return; }
  }
  const p = spotIn(grid, rng, C ?? N, 5, (x, y) => gap({ x, y }, N) > 1.4); if (p) walk(o, p[0], p[1], 'pick'); else { o.s = 'stand'; o.t = 100; }
}
function arrive(grid, rng, o, N, tick, cs) {
  const go = o.go; o.go = null; o.s = 'stand'; o.t = 30 + Math.floor(rng() * 60);
  if (go === 'sea') { if (seaAt(grid, o.x, o.y)) { o.s = 'swim'; o.t = 0; o.since = tick; burst(o.x, o.y, 'splash'); } else toSea(grid, rng, o); return; }
  if (go === 'pick' && N) { o.stone = true; walk(o, N.x + (o.sex === 'F' ? -0.42 : 0.42), N.y + 0.05, 'put'); return; }
  if (go === 'steal' && N) {
    const v = nests(cs).find(n => n.id === o.from), seen = onesOf(grid, 'penguin').find(c => c.k === 'penguin' && c !== o && !c.gone && c.nid === o.from && c.s !== 'sleep' && v && gap(c, v) < 1);
    if (seen) { scared(o, seen.x, seen.y, tick, 'penguin', 0.2); seen.face = o.x >= seen.x ? 1 : -1; seen.squawk = tick + 60; const C = cs.penguinHome, p = C && spotIn(grid, rng, C, 3); if (p) walk(o, p[0], p[1], 'home'); return; }   // el dueño lo corre a los gritos
    if (v?.st > 1) { v.st--; o.stone = true; (grid.eth ??= {}).pinguinoRoba = (grid.eth.pinguinoRoba ?? 0) + 1; }
    walk(o, N.x + (o.sex === 'F' ? -0.42 : 0.42), N.y + 0.05, 'put'); return;
  }
  if (go === 'put') { if (o.stone && N) { N.st = Math.min(14, N.st + 1); (grid.eth ??= {}).pinguinoPiedra = (grid.eth.pinguinoPiedra ?? 0) + 1; if (mateHome(o, N)) { o.gift = tick + 70; o.face = o.mate.x >= o.x ? 1 : -1; } } o.stone = false; return; }   // se la deja a los pies, con una reverencia
  if (go === 'feed' && N) { const k = kidsOf(grid, N).find(c => gap(c, o) < 1 && (c.vf ?? 1) < 0.85); if (k && (o.vf ?? 0) > 0.35) regurgitate(o, k, tick); }
}
function regurgitate(o, kid, tick) { o.s = 'feed'; o.t = 90; o.face = kid.x >= o.x ? 1 : -1; const n = Math.min(0.3, (o.vf ?? 0.5) - 0.25); if (n <= 0) return; o.vf -= n * 0.8; fed(kid, n); kid.fedAt = tick; kid.look = { x: o.x, y: o.y, until: tick + 80 }; }
function sit(o, N) { o.s = 'sit'; o.t = 0; N.cool = 0; }
// Echado sobre los huevos (o los pichones recién nacidos): espera a que vuelva la pareja, y ahí cambian.
function brood(grid, rng, o, N, tick, env) {
  const kids = N ? kidsOf(grid, N) : [], small = kids.some(c => tick - (c.born ?? 0) < GUARD);
  if (!N || (!(N.eggs > 0) && !small)) { o.s = 'stand'; o.t = 20; return; }
  N.cool = 0; o.t++;
  const pal = o.mate; if (pal && !pal.gone && pal.s === 'sit' && pal.nid === o.nid && gap(pal, N) < 0.3 && (gap(o, N) > gap(pal, N) || gap(o, N) === gap(pal, N) && o.sex === 'M')) { walk(o, N.x + (o.sex === 'F' ? -0.45 : 0.45), N.y + 0.05, 'home'); return; }   // la pareja ya está echada: se le para al lado y espera su turno
  const off = gap(o, N); if (off > 0) { const k = Math.min(1, WALK / off); o.x += (N.x - o.x) * k; o.y += (N.y - o.y) * k; }   // se acomoda encima de a poco
  if (o.t % 240 === 0 && rng() < 0.5) o.face = -(o.face ?? 1);           // se acomoda y da vuelta los huevos
  if (o.t % 60 !== 0) return;
  const hungryKid = (o.vf ?? 1) > 0.45 && kids.find(c => (c.vf ?? 1) < 0.6); if (hungryKid) { fed(hungryKid, 0.15); o.vf -= 0.12; o.nod = tick + 60; }
  const m = o.mate, there = mateHome(o, N) && m.s !== 'sit' && (m.vf ?? 0) > Math.max(0.55, o.vf ?? 0);
  if (there) { sit(m, N); m.gift = o.gift = tick + 70; walk(o, N.x + (m.x > N.x ? -0.45 : 0.45), N.y + 0.05, 'home'); (grid.eth ??= {}).pinguinoTurno = (grid.eth.pinguinoTurno ?? 0) + 1; return; }   // el cambio de turno: se saludan
  if ((o.vf ?? 1) < 0.12) { o.s = 'stand'; o.t = 1; }                     // no da más: los deja solos y se va a comer
}
function atSea(grid, rng, o, N, tick, env, cs, wet) {
  if (!wet) { o.s = 'stand'; o.t = 30; o.fish = null; if (o.sea && o.young) return; return; }
  if (o.s !== 'swim' && o.s !== 'walk') { o.s = 'swim'; o.t = 0; }
  if (o.s === 'walk' && o.go !== 'sea') {                                // volviendo: nada hasta la orilla y sale
    const r = goTo(grid, o, o.tx, o.ty, WALK, CRUISE); if (r === 'lost' || --o.t <= 0) { o.s = 'swim'; o.t = 0; } else if (r) arrive(grid, rng, o, N, tick, cs); return;
  }
  o.s = 'swim'; o.since ??= tick;
  if (o.trip && !o.fish) { if (voyage(grid, rng, o, tick, CRUISE, true)) return; o.t = 0; o.since = tick; }
  if (o.fish) { const r = chaseFish(grid, rng, o, FISHING, tick); if (!r) return; o.t = 0; }
  if (!(o.dive ? diveTo(grid, o, o.tx, o.ty, CRUISE) : amble(grid, o, o.tx, o.ty, WALK, CRUISE, 0.1)) && --o.t > 0) { if (tick % 40 === 0 && (o.vf ?? 1) < 0.94) hunt(grid, o, 5); return; }
  o.dive = false;
  const C = colony(grid, cs), full = (o.vf ?? 1) > 0.9, home = C && (full || (env.hour > 18.3 - mindOfC(o).nervous * 1.6 && (o.vf ?? 1) > 0.3) || (env.night && (o.vf ?? 1) > 0.2) || (tick - o.since > DAY * 0.7 && (o.vf ?? 1) > 0.45));
  if (home && setOut(grid, rng, o, tick, 0, sideOf(grid, C.x, C.y))) return;   // la colonia quedó del otro lado: a cruzar
  if (home) {
    const to = N ?? C;
    if (gap(o, to) < 9) { const p = N ? [N.x + (o.sex === 'F' ? -0.42 : 0.42), N.y + 0.05] : spotIn(grid, rng, C, 2.6) ?? [C.x, C.y]; const l = landingNear(grid, rng, o, 12, (i, x, y) => -Math.hypot(x - p[0], y - p[1])); if (l) { o.since = null; walk(o, l.x, l.y, 'home', 1200); return; } }
    const p = swimSpot(grid, rng, o, 8, 'home'); if (p) { [o.tx, o.ty] = p; o.t = 300; return; }
  }
  if (!N?.eggs && !env.night && env.hour < 14 && !(N && kidsOf(grid, N).length) && setOut(grid, rng, o, tick, 0.02 + mindOfC(o).curious * 0.07)) return;   // sin huevos ni pichones, a pescar a la otra costa
  if ((o.vf ?? 1) < 0.94 && hunt(grid, o, (o.vf ?? 1) < 0.5 ? 22 : 10)) return;
  if ((o.vf ?? 1) > 0.6 && rng() < (C ? 0.12 : env.night ? 0.8 : 0.35)) { const up = iceNear(grid, rng, o, 8); if (up) { walk(o, up.x, up.y, 'ice', 500); return; } }   // un rato arriba de un iceberg
  const far = (o.vf ?? 1) < 0.8 ? searchSpot(grid, rng, o, 'penguin', tick, true) : null; o.dive = !!far;   // con hambre va lejos, y el hielo lo pasa por abajo
  const p = far ?? swimSpot(grid, rng, o, 7, null) ?? seaBy(grid, o.x, o.y, 3);
  if (p) { [o.tx, o.ty] = p; o.t = 360; }
}
function hunt(grid, o, r) { const f = catchNear(grid, o, r, 4); if (!f) return false; o.fish = f.c; o.t = 220; return true; }   // la lisa grande no le entra
// El pichón: en el nido mientras es chico; después en la guardería, apretado con los otros, y corre a pedirle comida al padre que llega.
function chickStep(grid, rng, o, N, tick, env, cs) {
  const age = tick - (o.born ?? tick); o.sz = Math.min(1, 0.4 + age / FLEDGE * 0.6);
  if (letsGo(o, tick, FLEDGE / YEAR)) { o.sea = true; o.nid = null; o.s = 'stand'; o.t = 60; o.sz = 1; return; }                 // mudó el plumón: al mar por primera vez
  if (seaAt(grid, o.x, o.y)) { const l = landingNear(grid, rng, o, 9); if (l) goTo(grid, o, l.x, l.y, WALK, 0.02); return; }
  if (age < GUARD && N) { if (gap(o, N) > 0.45) goTo(grid, o, N.x + ((o.e ?? 0) % 2 ? 0.22 : -0.22), N.y + 0.12, WALK, WALK); o.s = 'nest'; return; }
  if (o.s === 'walk') { const r = goTo(grid, o, o.tx, o.ty, 0.016, WALK); if (r || --o.t <= 0) { o.s = 'stand'; o.t = 120 + Math.floor(rng() * 200); } return; }
  if (o.s === 'nest') o.s = 'stand';
  if (tick % 40 === 0 && (o.vf ?? 1) < 0.7) { const p = onesOf(grid, 'penguin').find(c => c.k === 'penguin' && !c.young && !c.gone && c.nid === o.nid && c.nid != null && c.s !== 'swim' && gap(c, o) < 4 && (c.vf ?? 0) > 0.4); if (p) { o.s = 'walk'; o.tx = p.x + 0.3; o.ty = p.y + 0.05; o.t = 300; return; } }
  if (--o.t > 0) return;
  const pals = onesOf(grid, 'penguin').filter(c => c !== o && c.k === 'penguin' && c.young && !c.sea && !c.gone && tick - (c.born ?? 0) > GUARD), q = pals.length ? { x: pals.reduce((s, c) => s + c.x, 0) / pals.length, y: pals.reduce((s, c) => s + c.y, 0) / pals.length } : N ?? cs.penguinHome;
  const p = q && spotIn(grid, rng, q, 0.9 + pals.length * 0.12, (x, y) => !pals.some(c => Math.hypot(c.x - x, c.y - y) < 0.3)); o.t = 200 + Math.floor(rng() * 300);
  if (p && (gap(o, q) > 1.2 || rng() < 0.4)) { o.s = 'walk'; [o.tx, o.ty] = p; } else o.s = bedC(o, env.night) ? 'sleep' : 'stand';
}
function alarm(w, grid, rng, o, tick, env, wet) {
  for (const m of menaces(w, grid, tick)) {
    const d = Math.hypot(m.x - o.x, m.y - o.y); if (d > 6 || !!m.wet !== wet || hidden(m, rng)) continue;
    const far = (m.k === 'human' ? 1.5 : 3.4) * fleeScale(o, tick) * whoK(o, m, tick) * (o.s === 'sit' ? 0.5 : 1);           // casi no le temen a la gente; el que empolla aguanta hasta lo último
    if (d > far || !notices(w, o, m, d, env.night)) continue;
    if (m.k === 'leopard') o.leoAt = tick;
    penguinScare(grid, rng, o, m, tick); return true;
  }
  if (!wet && o.s !== 'sit' && !(o.young && !o.sea) && spotLeopard(w, grid, rng, o, tick, env.night) && o.s === 'walk' && o.go === 'sea' && doubts(o, tick)) { o.s = 'stand'; o.go = null; o.t = 120 + Math.floor(rng() * 160); return true; }   // iba al agua y la vio: se frena
  return false;
}
export function penguinScare(grid, rng, o, from, tick) {
  scared(o, from.x, from.y, tick, from.k ?? null, 0.5); o.fish = null; o.go = null; o.stone = false; o.squawk = tick + 60;
  const wet = seaAt(grid, o.x, o.y), a = Math.atan2(o.y - from.y, o.x - from.x);
  if (o.young && !o.sea && !wet) { o.s = 'walk'; o.tx = o.x + Math.cos(a) * 1.5; o.ty = o.y + Math.sin(a) * 1.5; if (!free(grid, o.tx, o.ty)) { o.tx = o.x; o.ty = o.y; } o.t = 120; return; }
  o.safe = false;
  const up = wet && (from.k === 'shark' || from.k === 'orca' || from.k === 'leopard' || from.big) ? refuge(grid, rng, o, from) : null;
  if (up) { o.s = 'flee'; o.tx = up.x; o.ty = up.y; o.t = 420; o.safe = true; return; }        // de un salto arriba de un iceberg, o a la orilla
  const p = wet ? swimSpot(grid, rng, o, 7, 'home') : seaBy(grid, o.x, o.y, 6) ?? [o.x + Math.cos(a) * 3, o.y + Math.sin(a) * 3];
  if (p) { o.s = 'flee'; [o.tx, o.ty] = p; o.t = 220; }
}

// ---- lo suyo, cada uno a su tiempo (ai/growing.js) ----
// El macho elige un lugar en la colonia, junta piedras y llama con el pico para arriba. La hembra sola mira a los que llaman y se queda con uno, según él y según
// el nido. Casi siempre siguen juntos; si perdieron los huevos, a veces ella prueba con otro (animaldiversity.org/accounts/Pygoscelis_papua).
const LIFE = 40, tell = (grid, k) => { (grid.eth ??= {})[k] = (grid.eth[k] ?? 0) + 1; }, flock = grid => onesOf(grid, 'penguin').filter(c => c.k === 'penguin' && !c.gone);
// Su época de armar el nido: cada uno arranca y termina cuando le parece.
const nesting = (o, tick) => { const y = (tick % YEAR) / YEAR, m = mindOfC(o); return y > 0.92 - m.bold * 0.14 || y < 0.22 + m.social * 0.14; };
const newNest = (cs, o, x, y) => { cs.penguinId = (cs.penguinId ?? 0) + 1; nests(cs).push({ id: cs.penguinId, x, y, st: 1, eggs: 0, at: 0, cool: 0 }); o.nid = cs.penguinId; };
const lot = (grid, rng, o, C, L, tick) => spotIn(grid, rng, C, 3.4, (x, y) => !L.some(n => Math.hypot(n.x - x, n.y - y) < 1) && dangerAt(o, x, y, tick) < 1);
function pair(f, m, tick) { f.mate = m; m.mate = f; bond(f, m, tick); f.nid = m.nid ?? f.nid; m.nid = f.nid; f.lostEggs = undefined; }
function lifeStep(grid, rng, o, N, tick, env, cs) {
  if (o.young) { if (o.sea && letsGo(o, tick, 0.8)) { o.young = false; o.sea = false; } return; }
  if (o.nid != null && !N) o.nid = null;
  if (o.mate && (o.mate.gone || o.mate.mate !== o)) o.mate = null;
  const C = colony(grid, cs); if (!C || seaAt(grid, o.x, o.y) || gap(o, C) > 6 || !adultAt(o, tick, 1.4)) return;
  const all = flock(grid), y = (tick % YEAR) / YEAR;
  if (o.sex === 'M') { if (o.nid == null && nesting(o, tick) && o.s === 'stand') { const p = lot(grid, rng, o, C, nests(cs), tick); if (p) { newNest(cs, o, p[0], p[1]); if (o.mate) o.mate.nid = o.nid; } } return; }
  if (o.mate) {
    if (o.nid == null && o.mate.nid != null) o.nid = o.mate.nid;
    if (o.lostEggs && o.lostEggs !== env.year && nesting(o, tick)) {     // el año pasado les fue mal: ¿sigue con él?
      const m = o.mate; o.lostEggs = undefined; if (taste(o, m) < 0.42 + mindOfC(o).curious * 0.2 - mindOfC(o).social * 0.1) { o.mate = null; m.mate = null; o.nid = null; tell(grid, 'pinguinoSepara'); }
      return;
    }
    if (!N || N.eggs || N.st < 3 || gap(o, N) > 1.3 || o.s !== 'stand' || kidsOf(grid, N).length || !ready(o, tick, env.year, all.length / (penguinRoom(grid) + 4), { years: 1.4, to: 0.45 })) return;
    o.bredYear = env.year; Object.assign(N, { eggs: 1, at: tick, w: [0], more: 1, cool: 0, cc: 0 }); o.go = null; sit(o, N); tell(grid, 'pinguinoPone'); env.news?.('Una pingüina puso un huevo: con el padre lo van a empollar por turnos'); return;
  }
  if (!nesting(o, tick) && y > 0.5) return;                              // sola: mira a los que llaman
  let best = null, bs = 0.72 - (y > 0.5 ? 0 : y) * 0.8;
  for (const m of all) if (m.sex === 'M' && !m.mate && m.want === 'Court' && !kin(o, m)) { const n = nestOf(cs, m); if (!n || gap(m, n) > 1.4) continue; const q = taste(o, m) * 0.75 + Math.min(1, n.st / STONES) * 0.25; if (q > bs) { bs = q; best = m; } }
  if (best) { pair(o, best, tick); best.gift = o.gift = tick + 70; const n = nestOf(cs, best); walk(o, n.x - 0.42, n.y + 0.05, 'home'); tell(grid, 'pinguinaElige'); }
}
// Una vez por día: los nidos que ya no son de nadie, y si falta uno de los dos, llega un grupo.
export function penguinDay(grid, rng, list, tick, env, cs) {
  const all = list.filter(c => c.k === 'penguin' && !c.gone), L = nests(cs), C = colony(grid, cs); let news = null;
  const grown = all.filter(c => !c.young);
  cs.penguinNests = L.filter(n => free(grid, n.x, n.y) && all.some(c => c.nid === n.id));
  const { land } = coldShore(grid), F = grown.some(c => c.sex === 'F'), M = grown.some(c => c.sex === 'M');
  if (C && land.length >= ENOUGH && (!F || !M) && tick - (cs.penguinIn ?? -1e9) > 5 * DAY) { cs.penguinIn = tick; putIn(grid, rng, list, tick, 6, C); news ??= 'Llegó un grupo de pingüinos a la costa helada'; }
  return news;
}
// Los huevos: se enfrían si nadie los tapa, y nacen a su tiempo. Cada 20 ticks.
export function penguinNestTick(grid, rng, list, tick, cs) {
  let news = null;
  for (const N of cs.penguinNests ?? []) {
    if (!(N.eggs > 0)) continue;
    const by = list.filter(c => c.k === 'penguin' && !c.gone && c.nid === N.id && !c.young);
    N.w ??= Array(N.eggs).fill(tick - N.at); const f = by.find(c => c.sex === 'F') ?? by[0], lost = () => { N.eggs = 0; N.cool = 0; N.w = null; N.more = 0; if (f) f.lostEggs = f.bredYear; tell(grid, 'pinguinoHuevoFrio'); };
    if (!f) { N.eggs = 0; N.w = null; continue; }
    if (by.some(c => c.s === 'sit')) { N.w = N.w.map(v => v + 20); N.cool = Math.max(0, (N.cool ?? 0) - 20); } else { N.cool = (N.cool ?? 0) + 20; N.cc = (N.cc ?? 0) + 20; }   // cc: todo el rato que estuvieron destapados
    if (N.cool > CHILL) { for (let q = 0; q < N.w.length; q++) leaveEgg(grid, 'penguin', 'rot', tick, { nest: 'p' + N.id, cold: 1 }); lost(); continue; }
    if (N.more > 0 && tick - N.at > 0.3 * DAY) { N.more = 0; if ((f.vf ?? 0) > 0.35 && gap(f, N) < 1.2) N.w.push(0); }   // el segundo, unos días después
    { const o = by.find(c => c.s === 'sit'); if (o && N.w.length && cracks(rng, 'penguin', o, 20 / HATCH * N.w.length)) { N.w.pop(); leaveEgg(grid, 'penguin', 'broken', tick, { nest: 'p' + N.id }); if (!N.w.length) { lost(); continue; } } }
    N.eggs = N.w.length; if (N.w[0] < HATCH) continue;
    const m = by.find(c => c !== f) ?? f, k = N.kid = (N.kid ?? 0) + 1;
    const bad = (N.cc ?? 0) / (HATCH + (N.cc ?? 0)), why = spoil(rng, 'penguin', bad); N.w.shift(); if (why) leaveEgg(grid, 'penguin', why, tick, { nest: 'p' + N.id, ...(why === 'rot' && bad > 0.2 ? { cold: 1 } : {}) }); else { list.push(hatch(newPenguin(rng() < 0.5 ? 'M' : 'F', N.x + (k % 2 ? 0.22 : -0.22), N.y + 0.12, rng, { young: true, born: tick, nid: N.id, s: 'nest', vf: 0.75, sz: 0.4, par: [snap(f), snap(m)] }), tick, k % 2)); tell(grid, 'pinguinoNace'); }
    N.eggs = N.w.length; if (N.eggs) continue;
    N.w = null; if (!list.some(c => c.k === 'penguin' && c.young && c.nid === N.id && !c.gone)) { f.lostEggs = f.bredYear; continue; }   // no nació ninguno
    news ??= 'Nacieron pichones de pingüino en la colonia';
  }
  return news;
}
function putIn(grid, rng, list, tick, n, C, sea = true) {
  for (let k = 0; k < n; k++) {
    const p = spotIn(grid, rng, C, 3); if (!p) continue; const q = sea ? seaBy(grid, p[0], p[1], 6) ?? p : p;
    list.push(newPenguin(k % 2 ? 'M' : 'F', q[0], q[1], rng, { s: sea ? 'swim' : 'stand', born: tick - Math.floor((2 + rng() * 6) * YEAR) }));
  }
}
export function initPenguins(grid, rng, list, tick, cs) {
  const C = colony(grid, cs); if (!C || coldShore(grid).land.length < ENOUGH) return;
  putIn(grid, rng, list, tick, startFew(grid, Math.min(14, 2 * Math.round(penguinRoom(grid) * 0.35)), 8), C, false);
  const now = list.filter(c => c.k === 'penguin' && !c.gone), free = now.filter(c => c.sex === 'M');   // la colonia ya existía: los que vienen de otros años, con su pareja
  for (const f of now) if (f.sex === 'F' && free.length) { pair(f, free.sort((a, b) => taste(f, b) - taste(f, a)).shift(), tick); const p = lot(grid, rng, f, C, nests(cs), tick); if (p) { newNest(cs, f, p[0], p[1]); f.mate.nid = f.nid; } }
  penguinDay(grid, rng, list, tick, { phase: 2, sd: 0 }, cs);
}
export function releasePenguin(grid, x, y, rng, tick) {
  const cs = grid.critterState, C = coldShore(grid).land.length >= ENOUGH ? colony(grid, cs) : null, wet = seaAt(grid, x + 0.5, y + 0.5);
  for (let k = 0; k < 2; k++) grid.critters.push(newPenguin(k ? 'M' : 'F', x + 0.3 + k * 0.4, y + 0.5, rng, { s: wet ? 'swim' : 'stand', t: 30, vf: 0.8, born: tick - Math.floor(3 * YEAR) }));
  return C ? 'Una pareja de pingüinos: van a la colonia, en la costa nevada' : 'Una pareja de pingüinos... pero no hay costa nevada donde hacer la colonia: con el pincel Nieve, al lado de la costa, tendrían dónde';
}

// ---- la ficha ----
export function penguinDoing(c, tick) {
  if (c.fish) return 'persiguiendo un pez bajo el agua';
  if (tripLabel(c) && c.s === 'swim') return tripLabel(c);
  if (c.s === 'walk') return { sea: c.slide ? 'deslizándose de panza hacia el mar' : 'caminando hacia el mar, a pescar', home: 'volviendo a la colonia', pick: 'buscando una piedrita para el nido', put: 'llevando una piedrita al nido', steal: 'yendo a robarle una piedrita al vecino', feed: 'yendo a darle de comer a su pichón', ice: 'yendo a treparse al hielo' }[c.go] ?? 'caminando por la colonia';
  if ((c.gift ?? 0) > tick) return 'saludando a su pareja con una reverencia';
  return { swim: 'pescando cerca de la costa', stand: !c.young && tick - (c.leoAt ?? -1e9) < 400 ? 'dudando: vio a una foca leopardo en el agua' : c.ice ? 'arriba del hielo, mirando el agua antes de tirarse' : c.young && !c.sea ? 'en la guardería, con los otros pichones' : 'parado en la colonia', sit: 'echado en el nido, dándoles calor a los suyos', sleep: c.ice ? 'durmiendo arriba del hielo' : 'durmiendo', feed: 'dándole de comer a su pichón', nest: 'en el nido, abajo de su padre o su madre', flee: c.safe ? '¡escapando! Va a saltar arriba de un hielo o de la orilla' : '¡escapando!' }[c.s] ?? 'en la colonia';
}
export const penguinInfo = (grid, c) => `<strong>${c.young ? (c.sea ? 'Pingüino joven' : 'Pichón de pingüino') : 'Pingüino'}</strong>${penguinDoing(c, grid.tickNow ?? 0)} · Come peces chicos y krill. Hace el nido con piedritas, y la pareja empolla y pesca por turnos. Los pichones más grandes se juntan en una guardería. Lo cazan el oso polar, la orca, el tiburón y la foca leopardo. Para salvarse de los del agua salta arriba de un iceberg`;
