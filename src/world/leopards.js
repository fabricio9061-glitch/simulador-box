// La foca leopardo: la cazadora solitaria del borde del hielo. Cómo es la de verdad, y qué se tomó de ahí (en.wikipedia.org/wiki/Leopard_seal,
// animaldiversity.org/accounts/Hydrurga_leptonyx):
// · Mide unos tres metros y la hembra es más grande que el macho. Vive sola casi todo el año; se juntan solo para aparearse y la madre con su cría.
// · Come mucho kril, que cuela con las muelas, y peces; también pingüinos y crías de otras focas. Por eso no depende de ninguna presa.
// · Ronda el borde del hielo casi toda hundida y espera a que los pingüinos entren al agua. Lo que agarra lo sacude contra la superficie.
// · En verano el macho canta bajo el agua muchas horas por día, cabeza abajo. La cría nace sobre el hielo y mama cerca de un mes.
// · Lo único que la caza es la orca.
// Los pingüinos y las otras focas que la vieron le avisan a los de al lado y dudan antes de tirarse (spotLeopard y doubts, en cold-shore.js).
import { whoK } from '../ai/who-scares.js?v=954';
import { onesOf } from './kinds.js';
import { being } from './being.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { YEAR } from '../core/calendar.js?v=954';
import { burst } from '../core/fx.js';
import { canMilk, fatOf, milk } from './reserves.js';
import { fed } from './vitals.js';
import { onBirth, labor } from './critter-birth.js';
import { scared, notices, fleeScale, mindOfC, dozing, die, attacked } from './critter-mind.js';
import { decide } from '../ai/critter-brain.js';
import { ready, letsGo, adultAt, kin, taste, snap } from '../ai/growing.js';
import { dangerAt } from '../ai/mind.js';
import { bond } from '../ai/relations.js';
import { ate, mealFrac, taste as likes } from '../ai/diet.js';
import { learnHunt, huntSkill, teach } from '../ai/learning.js';
import { glideTo } from './steer.js';
import { swimBlow, swimAim } from './swim-blows.js';
import { seaWetAt } from './sea.js';
import { krillNear } from './krill.js';
import { seaWay } from './whales.js';
import { penguinScare } from './penguins.js';
import { sealScare } from './seals.js';
import { calmOf, FED } from './mad.js';
import { coldShore, seaAt, canStep, goTo, swimSpot, landingNear, seaBy, catchNear, chaseFish, searchSpot, diveTo, menaces, iceNear, iceOf, lurking, hopStep, surfacing, setOut, voyage, tripLabel, bergsOf, firm, ENOUGH } from './cold-shore.js';

const DAY = TICKS_PER_DAY;
const NURSE = 1.8 * DAY, WEAN = 2.2 * DAY, GROWN = 1.1 * YEAR;          // hasta cuándo mama, cuándo deja el hielo y cuándo es grande
const CRAWL = 0.012, CRUISE = 0.03, FISHV = 0.058, STRIKE = 0.08;       // acechando gana por sorpresa: en una carrera larga el pingüino se le va
const ODDS = { penguin: 0.42, seal: 0.45 }, FISHING = { v: FISHV, reach: 0.65, odds: 0.45, cause: 'foca leopardo', kg: 4 };
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), tell = (grid, k) => { (grid.eth ??= {})[k] = (grid.eth[k] ?? 0) + 1; };
export const newLeopard = (sex, x, y, rng, extra = {}) => (being({ k: 'leopard', x, y, z: 0, s: 'swim', t: 0, face: rng() < 0.5 ? -1 : 1, hx: 1, hy: 0, sex, ph: rng() * 6, tx: x, ty: y, sz: 1, ...extra }));
const all = grid => onesOf(grid, 'leopard').filter(c => c.k === 'leopard' && !c.gone);
const room = grid => Math.max(2, Math.min(5, Math.round(coldShore(grid).size / 40)));
const ashore = c => c.s === 'rest' || c.s === 'crawl' || c.s === 'nurse' || c.s === 'pup';
const nursling = (grid, o) => (o.sex === 'F' ? all(grid).find(c => c.mom === o) ?? null : null);
// Un tramo de nado: le da la vuelta a la tierra y pasa por abajo del hielo.
function sail(grid, o, tx, ty, v, tick) {
  const [wx, wy] = seaWay(grid, o, tx, ty, tick); o.dive = true;
  const r = diveTo(grid, o, wx, wy, v); if (r && Math.hypot(tx - o.x, ty - o.y) > 1) { o.wpAt = -1e9; return false; }
  return r;
}
function toSea(grid, o, s = 'back') {
  const p = seaBy(grid, o.x, o.y, 4); o.s = s; o.t = 900;
  if (p) { [o.tx, o.ty] = p; return; }
  const l = landingNear(grid, Math.random, o, 99); if (l) { o.tx = l.x; o.ty = l.y; }
}

// ---- cazar ----
// A quién se le anima: un pingüino en el agua, o una foca que todavía no creció. A la foca grande no.
function prey(w, grid, o, r, env, tick) {
  let best = null, bd = r;
  for (const k of ['penguin', 'seal']) {
    const L = onesOf(grid, k); let n = 0; for (const c of L) if (c.k === k && !c.gone) n++;
    if (n < 5) continue;                                                 // cuando quedan tan pocos no los encuentra, y se va a pescar (como la orca)
    for (const c of L) {
      if (c.k !== k || c.gone || c.aloft || k === 'seal' && !c.young) continue;
      const d = gap(c, o); if (d >= r || !seaWetAt(grid, c.x, c.y) || !c.under && !seaAt(grid, c.x, c.y)) continue;
      const q = d * (1.35 - huntSkill(o, k, ODDS[k])) / Math.max(0.3, likes(o, k) * 1.5); if (q < bd && notices(w, o, c, d, env.night)) { bd = q; best = c; }
    }
  }
  return best;
}
function strike(o, c) { o.prey = { c, id: c.k }; o.fish = null; o.s = 'hunt'; o.t = 110 + Math.round(mindOfC(o).bold * 40); o.cool = 0; }
function quit(o) { o.prey = null; o.s = 'swim'; o.t = 0; }
function hunt(w, grid, rng, o, tick, env) {
  const c = o.prey?.c, id = o.prey?.id;
  if (!c || c.gone) { quit(o); return; }
  const up = !c.under && !seaAt(grid, c.x, c.y);
  if (up || --o.t <= 0) {                                                // saltó al hielo, o la dejó atrás: no lo sigue
    learnHunt(o, id, false); ate(o, id, false); tell(grid, 'leopardoZafa'); if (up && id === 'penguin') tell(grid, 'leopardoAlHielo');
    o.miss = tick; quit(o); return;
  }
  const d = gap(c, o), lead = Math.min(1, d * 0.25);
  glideTo(o, c.x + (c.hx ?? 0) * lead, c.y + (c.hy ?? 0) * lead, STRIKE, 0.13, (x, y) => seaWetAt(grid, x, y)); if (iceOf(grid, o)) o.under = 1;
  if (d < 1.3) swimAim(o, c, c, tick, 'grab');
  if (d > 0.7 || tick < (o.cool ?? 0)) return;
  swimBlow(o, c, c, tick, 'grab'); burst(c.x, c.y, 'splash'); o.cool = tick + 34;
  if (rng() < ODDS[id] * (0.6 + huntSkill(o, id, 0.4) * 0.9) * (id === 'seal' ? 1.3 - 0.5 * (c.sz ?? 1) : 1)) {
    const mf = mealFrac('leopard', id, c.sz ?? 1); o.wx = c.x; o.wy = c.y; o.wt = tick;     // se acuerda de por dónde entran
    die(c, 'foca leopardo'); fed(o, mf); ate(o, id, true, mf); learnHunt(o, id, true); o.fedAt = tick; tell(grid, `leopardo_${id}`);
    o.prey = null; o.s = 'eat'; o.t = 170; return;
  }
  attacked(c, o.x, o.y, tick, 'leopard');
  (id === 'seal' ? sealScare : penguinScare)(grid, rng, c, { x: o.x, y: o.y, k: 'leopard' }, tick);
}
// Dónde esperar: al lado del hielo o de la orilla, donde vio u oyó a los que se tiran, o donde ya le fue bien. [x, y] o null.
function post(grid, rng, o, tick) {
  const { land } = coldShore(grid), ok = []; let best = null, bs = -1e9;
  for (const k of ['penguin', 'seal']) for (const c of onesOf(grid, k)) if (c.k === k && !c.gone && (k === 'penguin' || c.young) && gap(c, o) < 15) ok.push(c);   // los que alcanza a oír
  const near = (x, y) => { let n = 0; for (const c of ok) if (Math.hypot(c.x - x, c.y - y) < 5 && ++n > 3) break; return n; };
  const look = (x, y) => {
    const q = seaBy(grid, x, y, 2); if (!q) return; const a = Math.atan2(q[1] - y, q[0] - x), p = [1.5, 1, 0.5].map(k => [q[0] + Math.cos(a) * k, q[1] + Math.sin(a) * k]).find(p => seaAt(grid, p[0], p[1])) ?? q, d = Math.hypot(p[0] - o.x, p[1] - o.y); if (d > 24 || !berth(grid, p[0], p[1], x - p[0], y - p[1])) return;   // donde no entra entera, no
    const s = near(x, y) * 2.5 + (o.wx != null && Math.hypot(o.wx - p[0], o.wy - p[1]) < 4 ? 3 : 0) - d * 0.3 - dangerAt(o, p[0], p[1], tick) * 4 + rng() * 2;
    if (s > bs) { bs = s; best = p; }
  };
  for (let k = 0; k < 24 && land.length; k++) { const i = land[Math.floor(rng() * land.length)]; look(i % grid.w + 0.5, ((i / grid.w) | 0) + 0.5); }
  for (const b of bergsOf(grid)) if (firm(b) && gap(b, o) < 18) { const a = rng() * 6.283; look(b.x + Math.cos(a) * b.r * 1.3, b.y + Math.sin(a) * b.r * 1.3); }
  return best;
}

// ---- cada paso ----
export function leopardStep(w, grid, rng, o, tick, env) {
  hopStep(grid, o, 0.18); if (o.s !== 'hunt' && surfacing(grid, o, CRUISE)) return;
  const wet = !!o.under || seaAt(grid, o.x, o.y);
  if ((tick + (o.e ?? 0)) % 10 === 0 && o.s !== 'flee' && alarm(w, grid, rng, o, tick, env, wet)) return;
  if ((tick + (o.e ?? 0)) % LIFE === 0) lifeStep(grid, o, tick, env);
  if (o.s === 'pup') { pupStep(grid, o, tick); return; }
  if (o.s === 'flee') {
    if (goTo(grid, o, o.tx, o.ty, 0.03, FISHV * 1.15) || --o.t <= 0) { o.s = seaAt(grid, o.x, o.y) ? 'swim' : 'rest'; o.t = o.s === 'rest' ? 300 : 0; }
    return;
  }
  if (o.s === 'back') { const r = goTo(grid, o, o.tx, o.ty, CRAWL, CRUISE); if (r || --o.t <= 0) { if (seaAt(grid, o.x, o.y)) { o.s = 'swim'; o.t = 0; o.dryAt = tick + 900; burst(o.x, o.y, 'splash'); } else toSea(grid, o); } return; }
  if (o.s === 'out' || o.s === 'crawl') {
    if (!wet && o.s === 'out') { o.s = 'crawl'; burst(o.x, o.y, 'splash'); }
    const r = goTo(grid, o, o.tx, o.ty, CRAWL, CRUISE);
    if (r === 'lost' || --o.t <= 0) { o.s = wet ? 'swim' : 'rest'; o.t = 60; }
    else if (r) { const kid = nursling(grid, o); o.s = kid && gap(kid, o) < 1.5 ? 'nurse' : 'rest'; if (o.s === 'nurse') { if (Math.abs(kid.x - o.x) > 0.6) o.face = kid.x >= o.x ? 1 : -1; kid.face = -(o.face ?? 1); } o.t = 800 + Math.floor(rng() * 900); }
    return;
  }
  if (o.s === 'rest' || o.s === 'nurse') {
    if (wet) { o.s = 'swim'; o.t = 0; return; }
    if (--o.t > 0) return;
    if (iceOf(grid, o) && lurking(w, grid, o, tick)) { o.t = 160; o.peril = tick; return; }
    if (dozing(o) && (o.vf ?? 1) > 0.25) { o.t = 60; return; }
    const kid = nursling(grid, o), want = decide(o, tick, rng, { can: ['Rest', 'Sleep', 'Eat', 'Explore'], night: env.night, food: 0.6, extra: kid && (o.vf ?? 1) > 0.3 ? { Rest: 1.4 } : {} });
    if (want === 'Rest' || want === 'Sleep') { o.t = 400 + Math.floor(rng() * 500); return; }
    toSea(grid, o); return;
  }
  if (!wet) { toSea(grid, o); return; }
  if (o.s === 'swim' && !o.under) offShore(grid, o);
  if (o.s === 'hunt') { hunt(w, grid, rng, o, tick, env); return; }
  if (o.s === 'eat') { lieClear(grid, o, tick, 0.05); if (o.t % 42 === 0 && o.t > 40) burst(o.x + (o.hx ?? 1) * 0.6, o.y + (o.hy ?? 0) * 0.6, 'splash'); if (--o.t <= 0) quit(o); return; }   // lo sacude contra el agua
  if (o.s === 'lurk') { lurk(w, grid, rng, o, tick, env); return; }
  if (o.trip && !o.fish) { if (voyage(grid, rng, o, tick, CRUISE, true)) return; o.t = 0; }
  if (o.fish) { const r = chaseFish(grid, rng, o, FISHING, tick); if (!r) return; o.t = 0; }
  if (o.nap && o.nap <= tick) o.nap = dozing(o) && (o.vf ?? 1) > 0.25 ? tick + 60 : 0;
  if (o.nap) return;
  if (o.go === 'post') {                                                 // yendo a su puesto
    if (sail(grid, o, o.tx, o.ty, CRUISE, tick)) { o.go = null; o.dive = false; o.s = 'lurk'; o.t = 500 + Math.floor((1 - mindOfC(o).active) * 900); }
    else if (--o.t <= 0) { o.go = null; o.t = 0; }
    return;
  }
  const hungry = o.vf ?? 1;
  if (!sail(grid, o, o.tx, o.ty, CRUISE, tick) && --o.t > 0) {
    if (tick % 30 === 0 && hungry < 0.85 && !o.young && tick - (o.miss ?? -1e9) > 400 && !(calmOf(o, tick) && hungry >= FED)) { const c = prey(w, grid, o, 4.5, env, tick); if (c) { strike(o, c); return; } }
    if (tick % 50 === 0 && hungry < 0.85) fishing(grid, o, 5);
    return;
  }
  o.dive = false; think(w, grid, rng, o, tick, env);
}
// Es larga: que ni la cabeza ni la cola le queden arriba de la orilla o de un iceberg.
const BODY = [1.15, 0.6, -0.5, -0.95], BERTH = new WeakMap();
const clear = (grid, x, y, hx, hy) => BODY.every(k => seaAt(grid, x + hx * k, y + hy * k));
function offShore(grid, o, v = 0.02) {                                   // nadando: se corre un poco hacia el agua
  const hx = o.hx ?? 1, hy = o.hy ?? 0;
  for (const k of [1.15, -0.95]) if (!seaAt(grid, o.x + hx * k, o.y + hy * k)) { const x = o.x - hx * Math.sign(k) * v, y = o.y - hy * Math.sign(k) * v; if (seaAt(grid, x, y)) { o.x = x; o.y = y; } return; }
}
// Dónde y hacia qué lado entra entera, lo más parecido a como está: en un canal angosto se pone a lo largo. [x, y, hx, hy] o null.
function berth(grid, x, y, hx = 1, hy = 0) {
  const a0 = Math.atan2(hy, hx); let best = null, bs = 1e9;
  for (let r = 0; r < 1.5; r += 0.35) for (let j = 0; j < (r ? 8 : 1); j++) {
    const X = x + Math.cos(j * 0.785) * r, Y = y + Math.sin(j * 0.785) * r; if (r * 2 >= bs || !seaAt(grid, X, Y)) continue;
    for (let k = 0; k < 16; k++) { const d = (k & 1 ? 1 : -1) * Math.ceil(k / 2) * 0.3927, q = r * 2 + Math.abs(d); if (q < bs && clear(grid, X, Y, Math.cos(a0 + d), Math.sin(a0 + d))) { bs = q; best = [X, Y, Math.cos(a0 + d), Math.sin(a0 + d)]; } }
  }
  return best;
}
// Quieta (acechando o comiendo): se acomoda de a poco. false: ahí no entra.
function lieClear(grid, o, tick, v) {
  const hx = o.hx ?? 1, hy = o.hy ?? 0; if (clear(grid, o.x, o.y, hx, hy)) { BERTH.delete(o); return true; }
  let B = BERTH.get(o); if (!B || tick - B.t > 20) { const to = berth(grid, o.x, o.y, hx, hy); if (!to) { BERTH.delete(o); return false; } BERTH.set(o, B = { to, t: tick }); }
  const [X, Y, HX, HY] = B.to, dx = X - o.x, dy = Y - o.y, d = Math.hypot(dx, dy), m = Math.min(1, v / (d || 1)), x = o.x + dx * m, y = o.y + dy * m; if (seaAt(grid, x, y)) { o.x = x; o.y = y; }
  const turn = Math.atan2(hx * HY - hy * HX, hx * HX + hy * HY), a = Math.atan2(hy, hx) + Math.max(-0.05, Math.min(0.05, turn)); o.hx = Math.cos(a); o.hy = Math.sin(a); if (Math.abs(o.hx) > 0.2) o.face = o.hx > 0 ? 1 : -1;
  return true;
}
// Casi toda hundida, quieta al lado del hielo. Cada tanto asoma los ojos.
function lurk(w, grid, rng, o, tick, env) {
  o.sv = 0; if (!lieClear(grid, o, tick, 0.02)) { o.postAt = tick + 500; quit(o); return; }   // el hielo se le vino encima: se va a otro lado
  if (tick % 10 === 0 && (o.vf ?? 1) < 0.92) { const c = prey(w, grid, o, 5, env, tick); if (c) { strike(o, c); return; } }
  if (tick % 60 === 0) { const q = onesOf(grid, 'penguin').find(c => c.k === 'penguin' && !c.gone && gap(c, o) < 6); if (q && gap(q, o) > 0.3) { const d = gap(q, o), hx = (q.x - o.x) / d, hy = (q.y - o.y) / d; if (clear(grid, o.x, o.y, hx, hy)) { o.hx = hx; o.hy = hy; o.face = hx >= 0 ? 1 : -1; } } }   // se acomoda de frente a ellos
  if (--o.t > 0) return;
  learnHunt(o, 'post', false); o.postAt = tick + 700 + Math.floor(rng() * 1400); quit(o);   // no vino nadie: prueba con otra cosa
}
function fishing(grid, o, r) { const f = catchNear(grid, o, r); if (!f) return false; o.fish = f.c; o.t = 280; return true; }
function think(w, grid, rng, o, tick, env) {
  const m = mindOfC(o), food = o.vf ?? 1, kid = nursling(grid, o), tired = tick > (o.dryAt ?? 0);
  const her = !kid && food > 0.4 ? lady(grid, o, tick, env.year) : null;
  const want = decide(o, tick, rng, { extra: her ? { Court: 0.5 + m.bold * 0.25 } : {}, can: ['Eat', 'Explore', ...(her ? ['Court'] : []), ...(tired ? ['Rest', 'Sleep'] : [])], night: env.night, food: 0.5,
    add: o.preg && tick - o.preg > DAY ? { Rest: 0.6 } : kid && tick - (o.fedKid ?? 0) > DAY * 0.25 ? { Rest: 0.9 } : { Rest: 0.1 } });
  if (want === 'Court') {                                                // canta cabeza abajo y se va arrimando a donde la oyó
    if (gap(her, o) < 3) { o.nap = 0; const a = rng() * 6.283; o.tx = her.x + Math.cos(a) * 1.6; o.ty = her.y + Math.sin(a); if (!seaWetAt(grid, o.tx, o.ty)) { o.tx = her.x; o.ty = her.y; } o.t = 160; } else { o.tx = her.x; o.ty = her.y; o.t = 400; }
    return;
  }
  if (want === 'Eat') {
    const still = !o.young && food > 0.3 && !env.night && tick > (o.postAt ?? 0) && rng() < 0.3 + m.bold * 0.3 + (o.wx != null ? 0.15 : 0) - m.active * 0.15;
    if (still) { const p = post(grid, rng, o, tick); if (p) { [o.tx, o.ty] = p; o.go = 'post'; o.t = 1500; return; } }
    if (rng() < 0.45 * likes(o, 'krill')) { let b = null, bd = 24; for (const c of krillNear(grid, o.x, o.y, 24)) { const d = gap(c, o); if (d < bd && d > 3) { bd = d; b = c; } } if (b) { o.tx = b.x; o.ty = b.y; o.t = 900; return; } }   // va hasta la mancha de kril
    if (fishing(grid, o, food < 0.6 ? 18 : 10)) return;
    const q = searchSpot(grid, rng, o, 'leopard', tick, true); if (q) { [o.tx, o.ty] = q; o.t = 400; return; }
  }
  if (want === 'Rest' || want === 'Sleep') {
    if (haulOut(grid, rng, o, kid, tick)) return;
    const p = swimSpot(grid, rng, o, 9, 'home'); if (p) { [o.tx, o.ty] = p; o.t = 300; return; }
    o.nap = tick + 200; return;
  }
  if (!kid && setOut(grid, rng, o, tick, 0.02 + m.curious * 0.08)) return;
  const p = swimSpot(grid, rng, o, 8, null) ?? seaBy(grid, o.x, o.y, 3); if (p) { [o.tx, o.ty] = p; } o.t = 300;
}
// Sale a descansar lejos de las otras: primero un pedazo de hielo para ella sola.
function haulOut(grid, rng, o, kid, tick) {
  if (kid && gap(kid, o) < 16 && seaBy(grid, kid.x, kid.y, 4)) {         // se le acuesta al lado: la cría queda contra la panza, sin que una tape a la otra
    const q = [[0, -0.24], [0.2, -0.24], [-0.2, -0.24], [1.25, 0], [-1.25, 0]].find(([x, y]) => canStep(grid, kid.x + x, kid.y + y) && !seaAt(grid, kid.x + x, kid.y + y)) ?? [0, 0.24];
    Object.assign(o, { s: 'out', tx: kid.x + q[0], ty: kid.y + q[1], t: 1500, fedKid: tick }); return true;
  }
  const others = [...onesOf(grid, 'leopard'), ...onesOf(grid, 'seal'), ...onesOf(grid, 'polar'), ...onesOf(grid, 'penguin')].filter(c => c !== o && !c.gone);
  const like = (i, x, y) => { let s = -dangerAt(o, x, y, tick) * 5; for (const c of others) { const d = Math.hypot(c.x - x, c.y - y); if (d < 3) s -= (3 - d) * 3; } return s; };
  const ice = iceNear(grid, rng, o, 16, like), shore = landingNear(grid, rng, o, 13, like), l = ice && (!shore || gap(ice, o) - like(0, ice.x, ice.y) < gap(shore, o) - like(0, shore.x, shore.y) + 5) ? ice : shore;
  if (!l) return false;
  o.s = 'out'; o.tx = l.x; o.ty = l.y; o.t = 1500; return true;
}
// En el agua, solo le escapa a la orca (y al Kraken). Arriba, a la gente y al oso polar.
function alarm(w, grid, rng, o, tick, env, wet) {
  for (const m of menaces(w, grid, tick)) {
    if (m.k === 'leopard' || m.k === 'shark' || m.k === 'fox' || !!m.wet !== wet) continue;
    const d = Math.hypot(m.x - o.x, m.y - o.y); if (d > 8 || d > (m.k === 'human' ? 2 * (m.low ?? 1) : m.k === 'polar' ? 3.4 : 5.5) * fleeScale(o, tick) * whoK(o, m, tick) || !notices(w, o, m, d, env.night)) continue;
    if (o.s === 'pup') { scared(o, m.x, m.y, tick, m.k, 0.3); return false; }
    leopardScare(grid, rng, o, m, tick); return true;
  }
  return false;
}
export function leopardScare(grid, rng, o, from, tick) {
  scared(o, from.x, from.y, tick, from.k ?? null, 0.5); if (o.s === 'pup') return;
  o.fish = null; o.prey = null; o.nap = 0; o.go = null; o.dive = false;
  if (seaAt(grid, o.x, o.y) || o.under) { const p = swimSpot(grid, rng, o, 8, 'home'); if (p) { o.s = 'flee'; [o.tx, o.ty] = p; o.t = 220; } } else { toSea(grid, o, 'flee'); o.t = 400; }
}

// ---- lo suyo, cada una a su tiempo (ai/growing.js) ----
const LIFE = 40;
const willing = (grid, f, tick, year) => ready(f, tick, year, all(grid).length / (room(grid) + 2), { years: 2.2, to: 0.8 }) && !nursling(grid, f);
function lifeStep(grid, o, tick, env) {
  if (o.young) { if (o.s === 'pup') return; const a = tick - (o.born ?? 0); o.sz = Math.min(1, 0.6 + a / GROWN * 0.4); if (o.sz > 0.95 && letsGo(o, tick, GROWN / YEAR)) { o.young = false; o.sz = 1; } return; }
  if (o.sex !== 'F') return;
  if (o.preg) { if (tick - o.preg > 1.4 * DAY && !o.lab && o.s === 'rest' && !seaAt(grid, o.x, o.y)) { o.preg = undefined; bond(o, o.mate ?? o, tick); labor(o, tick); tell(grid, 'leopardoPare'); } return; }
  if (!seaAt(grid, o.x, o.y) || !willing(grid, o, tick, env.year)) return;
  let best = null, bs = 0.55 - (tick % YEAR) / YEAR * 0.3;
  for (const m of all(grid)) if (m.sex === 'M' && !m.young && m.want === 'Court' && !kin(o, m) && gap(m, o) < 4) { const q = taste(o, m); if (q > bs) { bs = q; best = m; } }
  if (best) { o.mate = best; o.preg = tick; o.bredYear = env.year; best.want = null; }
}
function lady(grid, o, tick, year) {                                     // bajo el agua el canto y la respuesta se oyen de muy lejos
  if (o.sex !== 'M' || !adultAt(o, tick, 2.4)) return null; let best = null, bd = 60;
  for (const f of all(grid)) if (f.sex === 'F' && !f.young && !kin(o, f)) { const d = gap(f, o); if (d < bd && seaAt(grid, f.x, f.y) && willing(grid, f, tick, year)) { bd = d; best = f; } }
  return best;
}
function pupStep(grid, o, tick) {
  if (seaAt(grid, o.x, o.y)) { if (o.up2 == null || tick > o.up2.t) { const p = iceNear(grid, Math.random, o, 20) ?? landingNear(grid, Math.random, o, 40); o.up2 = { x: p?.x ?? o.x, y: p?.y ?? o.y, t: tick + 400 }; } goTo(grid, o, o.up2.x, o.up2.y, CRAWL, CRUISE * 0.7); } else o.up2 = null;
  const m = o.mom, age = tick - (o.born ?? tick);
  if (m && (m.gone || age > NURSE * (0.8 + Math.min(1, m.vf ?? 1) * 0.3 + mindOfC(m).social * 0.2))) { if (!m.gone) teach(o, m, tick); o.mom = null; }
  o.sz = Math.min(0.6, 0.4 + age / WEAN * 0.2);
  if (m?.s === 'nurse' && !m.gone && canMilk(m, 0.2) && ((o.vf ?? 0) < 0.99 || fatOf(o) < 0.99)) { fed(o, 0.004); milk(m, 0.0006); }   // como la foca: engorda con la leche, y de esa grasa vive hasta que se tira
  if (o.mom || age < WEAN * (0.85 + mindOfC(o).nervous * 0.3)) return;
  toSea(grid, o);
}
onBirth('leopard', (grid, rng, f, tick) => {
  const q = [[0.05, 0.24], [-0.15, 0.24], [0.15, 0.2], [1.25, 0], [-1.25, 0]].find(([x, y]) => canStep(grid, f.x + x, f.y + y) && !seaAt(grid, f.x + x, f.y + y)) ?? [0, 0.1];   // contra la panza
  const c = newLeopard(rng() < 0.5 ? 'M' : 'F', f.x + q[0], f.y + q[1], rng, { s: 'pup', young: true, mom: f, born: tick, vf: 0.7, sz: 0.4, face: -(f.face ?? 1), par: [snap(f), snap(f.mate?.mi ? f.mate : f)] });
  grid.critters.push(c); return c;
}, (grid, rng, f, tick, env) => { f.mate = null; f.s = 'nurse'; f.t = 900; env.news?.('Nació una foca leopardo sobre el hielo: la madre la cuida sola'); });
// Una vez por día: si falta uno de los dos, llega de mar afuera.
export function leopardDay(grid, rng, list, tick, env, cs) {
  const grown = list.filter(c => c.k === 'leopard' && !c.gone && !c.young), F = grown.some(c => c.sex === 'F'), M = grown.some(c => c.sex === 'M');
  if (coldShore(grid).size < ENOUGH || (F && M) || tick - (cs.leopardIn ?? -1e9) < 5 * DAY) return null;
  cs.leopardIn = tick; return putIn(grid, rng, list, tick, !F && !M ? ['F', 'M'] : [F ? 'M' : 'F']) ? 'Una foca leopardo llegó nadando a la costa helada' : null;
}
function putIn(grid, rng, list, tick, sexes) {
  const C = coldShore(grid), land = C.isle.length > 8 ? C.isle : C.land.length >= ENOUGH ? C.land : C.ice; let n = 0, was = null;
  for (const sex of sexes) {
    let p = null; for (let k = 0; k < 40; k++) { const i = land[Math.floor(rng() * land.length)], q = seaBy(grid, i % grid.w + 0.5, ((i / grid.w) | 0) + 0.5, 3); if (q) { p = q; if (!was || Math.hypot(q[0] - was[0], q[1] - was[1]) > 8) break; } }   // cada una por su lado
    if (!p) continue; was = p; n++; list.push(newLeopard(sex, p[0], p[1], rng, { born: tick - Math.floor((3 + rng() * 7) * YEAR) }));
  }
  return n;
}
// Una sola pareja por isla: son solitarias y cazan a los pingüinos.
export function initLeopards(grid, rng, list, tick) { if (coldShore(grid).size >= ENOUGH) putIn(grid, rng, list, tick, ['F', 'M']); }
export function releaseLeopard(grid, x, y, rng, tick) {
  if (!grid.lakes?.some(L => L.sea)) return 'La foca leopardo vive en el mar: en este mapa no hay mar';
  const near = all(grid).filter(c => !c.young), sex = near.filter(c => c.sex === 'F').length <= near.filter(c => c.sex === 'M').length ? 'F' : 'M';
  const o = newLeopard(sex, x + 0.5, y + 0.5, rng, { vf: 0.7, born: tick - Math.floor(4 * YEAR) }), wet = seaAt(grid, o.x, o.y);
  if (!wet) { o.s = 'rest'; o.t = 40; } grid.critters.push(o); tell(grid, 'leopardoSuelta');
  return coldShore(grid).size < ENOUGH ? 'Una foca leopardo: caza en el borde del hielo, y acá no hay costa nevada ni isla de hielo' : wet ? 'Una foca leopardo: anda sola, y espera en el borde del hielo a los que se tiran al agua' : 'Una foca leopardo: en tierra apenas se arrastra, va a buscar el mar';
}

// ---- la ficha ----
export function leopardDoing(c, tick) {
  if (c.fish) return c.fish.k === 'krill' ? 'colando kril entre los dientes' : 'persiguiendo un pez bajo el agua';
  if (tripLabel(c) && c.s === 'swim') return tripLabel(c);
  if ((c.nap ?? 0) > tick) return dozing(c) ? 'durmiendo a flote, con la nariz afuera' : 'flotando quieta';
  if (c.s === 'swim' && c.go === 'post') return 'yendo a esperar al borde del hielo';
  if (c.s === 'swim' && c.want === 'Court') return 'cantando bajo el agua, cabeza abajo';
  const zz = dozing(c) ? 'durmiendo' : 'descansando';
  return { swim: 'nadando sola junto al hielo', lurk: 'acechando: casi toda hundida, quieta junto al borde', hunt: c.prey?.id === 'seal' ? '¡persiguiendo a una foca joven!' : '¡persiguiendo a un pingüino!', eat: 'comiendo lo que cazó', out: 'saliendo del agua', crawl: 'arrastrándose', rest: `${zz} ${c.ice ? 'arriba del hielo' : 'en la orilla'}`, nurse: 'dándole la teta a su cría', back: 'arrastrándose hacia el agua', flee: '¡escapando!',
    pup: dozing(c) ? 'durmiendo sobre el hielo' : c.mom ? 'sobre el hielo, esperando a su madre' : 'sola sobre el hielo, juntando ganas de tirarse' }[c.s] ?? 'en la costa';
}
export const leopardThought = (c, tick) => c.s === 'lurk' ? 'Quieta. Alguno se tiene que tirar.' : c.s === 'hunt' ? 'Ahora, antes de que llegue al hielo.' : c.s === 'swim' && c.go === 'post' ? 'Por ahí entran siempre al agua. Voy despacio, por abajo.' : tick - (c.miss ?? -1e9) < 300 ? 'Se me fue. Ya saben que estoy acá.' : c.want === 'Court' ? 'Canto cabeza abajo. De lejos me tiene que oír.' : c.preg && !c.ice ? 'Falta poco: busco un hielo para mí sola.' : c.fish?.k === 'krill' ? 'Un sorbo, aprieto los dientes y el agua se va.' : '';
export const leopardInfo = (grid, c) => `<strong>${c.young ? (c.s === 'pup' ? 'Cría de foca leopardo' : 'Foca leopardo joven') : 'Foca leopardo'}</strong>${leopardDoing(c, grid.tickNow ?? 0)} · Come kril y peces, y caza pingüinos y focas jóvenes esperando en el borde del hielo. Anda sola. Solo la caza la orca`;
