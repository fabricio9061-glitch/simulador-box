// Osos polares: viven solos en la costa fría y comen focas. Cómo son los de verdad, y qué se tomó de ahí:
// · Cazan esperando: se quedan quietos al borde del agua, a veces horas, hasta que una foca se asoma. También se arriman agachados a las que
//   descansan en la orilla. Las dos cosas casi siempre salen mal: por eso duermen o descansan la mayor parte del día, para no gastar.
// · Nadan muy bien, y usan los icebergs como otra orilla: se suben a esperar o a descansar (los del sureste de Groenlandia viven así casi todo el año).
//   También comen pájaros, huevos y animales muertos; una ballena en la playa los alimenta por mucho tiempo.
// · La hembra tiene uno o dos cachorros, que la siguen dos años y aprenden mirándola. Los adultos se evitan.
import { canMilk, milk } from './reserves.js';
import { edge } from './mettle.js?v=945';
import { onesOf } from './kinds.js';
import { being } from './being.js';
import { tagAlong } from '../ai/tag-along.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { mothering, pupStep, cradle, expect, nurseryText } from './nursery.js';
import { YEAR } from '../core/calendar.js?v=945';
import { burst } from '../core/fx.js';
import { fed } from './vitals.js';
import { onBirth, labor } from './critter-birth.js';
import { mouthTo, meatAt } from './bite.js';
import { die, attacked, mindOfC, dozing } from './critter-mind.js';
import { decide } from '../ai/critter-brain.js';
import { ready, letsGo, adultAt, kin, taste as taste1, snap } from '../ai/growing.js';
import { ate, mealFrac, taste } from '../ai/diet.js';
import { learnHunt, huntSkill } from '../ai/learning.js';
import { leapAt, leapOdds, leapOver } from '../ai/craft-small.js';
import { fightBack } from '../ai/fight.js';
import { blockedFrom } from '../ai/spoils.js';
import { bond } from '../ai/relations.js';
import { claim, myKill, biteC, killText } from '../ai/larder.js';
import { coldShore, seaAt, amble, goTo, seaBy, canStep, iceNear, iceOf, hopStep, setOut, voyage, weary, tripLabel, ENOUGH } from './cold-shore.js';
import { sealAshore, isPup } from './seals.js';
import { holdsC, newSeek, spot, whereNow } from '../ai/seek.js';

const DAY = TICKS_PER_DAY;
const WALK = 0.018, SNEAK = 0.012, RUSH = 0.085, SWIM = 0.03, ODDS = { seal: 0.28, pup: 0.75, surface: 0.32, penguin: 0.14, chick: 0.4 };
export const newPolar = (sex, x, y, rng, extra = {}) => (being({ k: 'polar', x, y, z: 0, s: 'walk', t: 0, face: rng() < 0.5 ? -1 : 1, hx: 1, hy: 0, sex, ph: rng() * 6, tx: x, ty: y, ...extra }));
export const polarRoom = grid => { const n = coldShore(grid).size; return n < 20 ? 1 : n < 60 ? 2 : n < 100 ? 3 : 4; };
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// La presa que le conviene: una foca en la orilla, una que asoma al lado del borde, o un pingüino distraído.
function prey(grid, o, r, tick) {
  let best = null, bd = r;
  for (const c of grid.critters) {
    if (c.gone || c.aloft || c.under || (c.k !== 'seal' && c.k !== 'penguin')) continue;
    const d0 = gap(c, o); if (d0 > r || !holdsC(null, o, c, null, c.x, c.y, d0, false, r)) continue;   // detrás de una roca o un témpano no la ve
    let kind = null;
    if (c.k === 'seal') kind = isPup(c, tick) ? 'pup' : sealAshore(c) ? 'seal' : null;
    else if (!seaAt(grid, c.x, c.y)) kind = c.young && !c.sea ? 'chick' : 'penguin';
    if (!kind) continue;
    const d = d0 * (1.3 - huntSkill(o, kind, ODDS[kind])) / Math.max(0.1, taste(o, c.k)) * (c.k === 'penguin' ? 2.2 : 1); if (d < bd) { bd = d; best = { c, kind }; }
  }
  return best;
}
function carrion(w, grid, o, tick) {
  const own = myKill(w, o, tick); if (own && gap(own, o) < 40) return own.e;
  let best = null, bd = 26;
  for (const e of w.query('Carcass', 'Position')) { const c = w.get(e, 'Carcass'), p = w.get(e, 'Position'); if (c.meat <= 3 || blockedFrom(o, e, tick)) continue; const d = gap(p, o); if (d < bd && canStep(grid, p.x, p.y)) { bd = d; best = e; } }
  return best;
}
export function polarStep(w, grid, rng, o, tick, env) {
  hopStep(grid, o, 0.12);
  if ((tick + (o.e ?? 0)) % LIFE === 0) lifeStep(grid, o, tick, env);
  if ((o.s === 'wait' || o.s === 'rest') && !o.young && seaAt(grid, o.x, o.y)) { o.s = 'walk'; o.t = 0; o.tx = o.x; o.ty = o.y; }   // se le deshizo el hielo debajo: a nadar
  if (o.young && o.mom) {
    const m = o.mom;
    if (m.gone) { o.mom = null; if (tick - (o.born ?? tick) < YEAR * 0.7) { die(o, 'huérfano'); return; } o.young = false; }
    else if (pupStep(grid, o, m, tick)) return;
    else { cubStep(w, grid, rng, o, m, tick); return; }
  }
  if ((o.s === 'walk' || o.s === 'rest') && !o.trip && mothering(grid, rng, o, tick, WALK, SWIM, () => bear(grid, rng, o, tick))) return;
  if (o.s === 'eat') {
    if (o.grip > tick) { const f = o.meal != null ? meatAt(w, o.meal) : null, y = f ? o.y + Math.max(-0.05, Math.min(0.05, f.y + 0.17 - o.y)) : o.y; if (canStep(grid, o.x, y)) o.y = y; return; }   // la aprieta con las manos y los dientes hasta que deja de moverse
    const c = o.meal != null ? w.get(o.meal, 'Carcass') : null;
    if (c && !mouthTo(o, meatAt(w, o.meal), 0.03, (x, y) => canStep(grid, x, y))) return;
    if (c && o.t % 12 === 0) biteC(o, c, 0.2);
    if (--o.t > 0 && (o.meal == null || (c && (o.vf ?? 1) < 0.98 && c.meat > 0.3))) return;
    if (c && c.meat > 2) claim(w, o.meal, o, o.e, 'polar', tick);
    o.meal = null; o.s = (o.vf ?? 0) > 0.7 ? 'rest' : 'walk'; o.t = o.s === 'rest' ? 900 : 0; o.tx = o.x; o.ty = o.y; return;
  }
  if (o.s === 'took') {                                                  // recién la mató: el cuerpo ya está en el suelo, a comer
    let e = null, bd = 1.8; for (const q of w.query('Carcass', 'Position')) { const d = gap(w.get(q, 'Position'), o); if (d < bd) { bd = d; e = q; } }
    if (e != null) { o.meal = e; o.s = 'eat'; o.t = 700; claim(w, e, o, o.e, 'polar', tick); } else if (--o.t <= 0) o.s = 'walk';
    return;
  }
  if (o.s === 'stalk' || o.s === 'pounce') { hunting(w, grid, rng, o, tick, env); return; }
  if (o.s === 'scav') {
    const f = w.has(o.meal, 'Carcass') ? w.get(o.meal, 'Position') : null; if (!f || --o.t <= 0 || blockedFrom(o, o.meal, tick)) { o.s = 'walk'; o.t = 0; o.meal = null; return; }
    if (gap(f, o) < 1.3) { o.s = 'eat'; o.t = 700; return; }
    if (goTo(grid, o, f.x, f.y, WALK * 1.4, SWIM) === 'lost') { o.s = 'walk'; o.meal = null; } return;
  }
  if (o.s === 'wait') {                                                  // quieto al borde del agua, mirando
    if (tick % 5 === 0) for (const c of onesOf(grid, 'seal')) if (c.k === 'seal' && !c.gone && !c.fish && gap(c, o) < 1.9 && (seaAt(grid, c.x, c.y) || sealAshore(c))) { o.prey = { c, kind: seaAt(grid, c.x, c.y) ? 'surface' : 'seal' }; o.s = 'pounce'; o.t = 26; return; }
    if (--o.t > 0) return;
    o.s = 'walk'; o.t = 0; learnHunt(o, 'surface', false); return;
  }
  if (o.s === 'rest') { if ((--o.t > 0 || dozing(o)) && (o.vf ?? 1) > 0.15) return; o.s = 'walk'; o.t = 0; }
  if (o.trip && weary(o) && !seaAt(grid, o.x, o.y)) { o.s = 'rest'; o.want = 'Sleep'; o.t = 600; o._leg = o.tripTo = null; return; }   // en la playa o arriba de un hielo, muerto de sueño: primero duerme y después sigue
  if (o.trip) { if (voyage(grid, rng, o, tick, SWIM, false)) return; o.t = 0; o.tx = o.x; o.ty = o.y; }
  const r = goTo(grid, o, o.tx, o.ty, WALK, SWIM);
  if (r === false && --o.t > 0) { if (tick % 60 !== 0 || (o.vf ?? 1) > 0.75) return; }
  if (r === true && o.go === 'edge') { o.go = null; const p = seaBy(grid, o.x, o.y, 2); if (p) { o.s = 'wait'; o.t = 700 + Math.floor(rng() * 1100); o.face = p[0] >= o.x ? 1 : -1; (grid.eth ??= {}).osoEspera = (grid.eth.osoEspera ?? 0) + 1; return; } }
  think(w, grid, rng, o, tick, env, r !== false || o.t <= 0);
}
function think(w, grid, rng, o, tick, env, idle) {
  const hungry = (o.vf ?? 1) < 0.72, dead = (o.vf ?? 1) < 0.85 ? carrion(w, grid, o, tick) : null, p = hungry ? prey(grid, o, (o.vf ?? 1) < 0.35 ? 24 : 13, tick) : null, { land, ice } = coldShore(grid);
  const her = (o.vf ?? 1) > 0.45 ? lady(grid, o, tick, env.year) : null;
  const want = decide(o, tick, rng, { extra: her ? { Court: 0.75 + mindOfC(o).bold * 0.25 - Math.max(0, 0.6 - (o.vf ?? 1)) } : {}, can: ['Rest', 'Sleep', 'Explore', ...(her ? ['Court'] : []), ...(dead != null ? ['Eat'] : []), ...(hungry && (p || land.length || ice.length) ? ['Hunt'] : [])], prey: p ? 1 : 0.45, food: dead != null ? 1 : 0, huntBelow: 0.72, night: env.night, add: { Rest: env.night ? 0.15 : 0.02, Explore: env.night ? -0.1 : 0.12 } });
  if (want === 'Eat') { o.meal = dead; o.s = 'scav'; o.t = 2600; return; }
  if (want === 'Hunt') {
    if (p) { o.prey = p; o.s = 'stalk'; o.t = 1100; return; }
    if (o.go === 'edge' && !idle) return;
    const near = land.map(i => ({ x: i % grid.w + 0.5, y: ((i / grid.w) | 0) + 0.55 })).map(q => ({ ...q, d: gap(q, o) + rng() * 9 })).sort((a, b) => a.d - b.d)[0];   // a esperar en el borde
    const berg = rng() < (ice.length ? 0.7 : 0.45) ? iceNear(grid, rng, o, 16, (b, x, y) => onesOf(grid, 'seal').some(c => c.k === 'seal' && !c.gone && Math.hypot(c.x - x, c.y - y) < 5) ? 6 : 0) : null;
    if (berg) { o.go = 'edge'; o.tx = berg.x; o.ty = berg.y; o.t = 1500; return; }              // o arriba de un iceberg: es otro borde donde esperar
    if (near) { o.go = 'edge'; o.tx = near.x; o.ty = near.y; o.t = 1500; return; }
  }
  if (!idle) return;
  o.go = null;
  if (want === 'Court') { o.wooAt = tick; const a = rng() * 6.283, d = gap(her, o); if (d < 2.6) { o.tx = o.x; o.ty = o.y; o.t = 150; o.face = her.x >= o.x ? 1 : -1; } else { o.tx = her.x + Math.cos(a) * 1.4; o.ty = her.y + Math.sin(a); if (!canStep(grid, o.tx, o.ty)) { o.tx = her.x; o.ty = her.y; } o.t = 400; } return; }   // la sigue, sin apurarla
  if (want !== 'Rest' && want !== 'Sleep' && !grid.critters.some(c => c.mom === o && !c.gone && tick - (c.born ?? 0) < YEAR * 0.5) && setOut(grid, rng, o, tick, 0.03 + mindOfC(o).curious * 0.1)) return;   // a nado hasta la otra costa; con cachorros chicos, no: no aguantan tanto en el agua
  if ((want === 'Rest' || want === 'Sleep') && !seaAt(grid, o.x, o.y)) { o.s = 'rest'; o.t = 800 + Math.floor(rng() * 1400); return; }
  const other = onesOf(grid, 'polar').find(c => c !== o && c.k === 'polar' && !c.gone && !c.young && c.mom !== o && gap(c, o) < 9 && !(o.sex === 'F' && wooing(c, tick) && (o.pals?.[c.e ?? 0] ?? 0) > 0));   // los grandes se evitan
  const floe = ice.length && rng() < (land.length ? 0.5 : 1) ? iceNear(grid, rng, o, land.length ? 14 : 40, b => rng() * 9 - Math.max(0, 14 - (other ? gap(b, other) : 14))) : null;
  if (floe) { o.tx = floe.x; o.ty = floe.y; o.t = 1500; return; }        // de placa en placa, por el mar helado
  const from = land.length ? land : null; let best = null, bs = 1e9;
  for (let k = 0; k < 16; k++) {
    const i = from ? from[Math.floor(rng() * from.length)] : -1, x = from ? i % grid.w + 0.5 + (rng() - 0.5) * 7 : o.x + (rng() - 0.5) * 24, y = from ? ((i / grid.w) | 0) + 0.5 + (rng() - 0.5) * 7 : o.y + (rng() - 0.5) * 24;
    if (!grid.inside(Math.floor(x), Math.floor(y)) || !grid.passable(Math.floor(x), Math.floor(y), false)) continue;
    const s = Math.abs(gap({ x, y }, o) - 8) + (other ? Math.max(0, 14 - gap({ x, y }, other)) * 2 : 0) + rng() * 5; if (s < bs) { bs = s; best = [x, y]; }
  }
  if (best) { [o.tx, o.ty] = best; o.t = 1500; } else o.t = 200;
}
function hunting(w, grid, rng, o, tick, env) {
  const p = o.prey, c = p?.c;
  if (!c || c.gone || --o.t <= 0) { if (c && !c.gone && o.s === 'pounce') { learnHunt(o, p.kind, false); leapOver(grid, o, p.kind, false, 'ran', tick, rng); } quit(o); return; }
  const d = o.near = gap(c, o);
  if (o.s === 'stalk') {
    if (d > 26 || (c.k === 'seal' && !sealAshore(c) && d > 3) || (c.k === 'penguin' && seaAt(grid, c.x, c.y))) { if (d < 9) leapOver(grid, o, p.kind, false, 'seen', tick, rng); quit(o); return; }   // se tiró al agua
    if (d < leapAt(o, p.kind, 2.6)) { o.s = 'pounce'; o.t = 45; return; }
    const S = (p.S ??= newSeek(c.x, c.y, tick));                          // si algo se la tapa, la busca donde la vio (ai/seek.js)
    if (tick % 4 === 0 && holdsC(w, o, c, null, c.x, c.y, d, env.night, 26)) spot(S, c.x, c.y, tick);
    else if (!S.on || tick % 4 === 0) {
      if (!whereNow(grid, S, o, c.e, 'polar', tick, rng, mindOfC(o).bold, (x, y) => canStep(grid, x, y))) { quit(o); return; }
      if (goTo(grid, o, S.gx, S.gy, WALK, SWIM) === 'lost') { S.gx = o.x; S.gy = o.y; } return;
    }
    if (goTo(grid, o, c.x, c.y, d > 7 ? WALK : SNEAK, SWIM) === 'lost') quit(o);
    return;
  }
  if (amble(grid, o, c.x, c.y, RUSH, RUSH * 0.6, 0.3) === 'wall') { quit(o); return; }
  if (gap(c, o) > 0.45) return;
  o.prey = null;
  const fb = p.kind === 'seal' ? fightBack(w, rng, tick, o, c, { surprise: true }) : null; if (o.gone) return;
  if (!fb?.quit && rng() < edge(w, o, c) * leapOdds(p.kind, o, 2.6) * ODDS[p.kind] * (0.6 + huntSkill(o, p.kind, 0.5) * 0.8)) {
    const id = c.k, mf = mealFrac('polar', id, c.sz ?? 1);
    if (seaAt(grid, c.x, c.y)) { burst(c.x, c.y, 'splash'); if (!seaAt(grid, o.x, o.y)) { c.x = o.x + 0.3 * (o.face ?? 1); c.y = o.y; } }   // la saca del agua de un tirón
    die(c, 'oso polar'); burst(o.x, o.y, 'dust'); ate(o, id, true, mf); learnHunt(o, p.kind, true); leapOver(grid, o, p.kind, true, null, tick, rng); (grid.polarKills ??= {})[p.kind] = (grid.polarKills[p.kind] ?? 0) + 1;
    if (Math.abs(c.x - o.x) > 0.02) o.face = c.x > o.x ? 1 : -1;
    o.grip = tick + (id === 'penguin' ? 18 : 40);
    if (id === 'penguin') { fed(o, mf); o.meal = null; o.s = 'eat'; o.t = 220; } else { o.s = 'took'; o.t = 40; }
    return;
  }
  learnHunt(o, p.kind, false); leapOver(grid, o, p.kind, false, fb?.quit ? 'hurt' : 'ran', tick, rng); ate(o, c.k, false); attacked(c, o.x, o.y, tick, 'polar'); quit(o); o.miss = tick;
}
function quit(o) { o.prey = null; o.s = 'walk'; o.t = 60; o.tx = o.x; o.ty = o.y; }
// El cachorro: la sigue con su propio ritmo, juega cuando ella descansa, se queda quieto cuando caza y come de lo que ella cazó.
function cubStep(w, grid, rng, o, m, tick) {
  const d = gap(m, o), side = o.side ??= rng() < 0.5 ? 1 : -1; o.sz = Math.min(0.85, 0.35 + (tick - (o.born ?? tick)) / YEAR * 0.4);
  if (m.s === 'eat' && m.meal != null && w.has(m.meal, 'Carcass')) {
    const car = w.get(m.meal, 'Carcass'), f = meatAt(w, m.meal); if (f && (o.vf ?? 1) < 0.98 && car.meat > 0.3) { if (mouthTo(o, { ...f, y: f.y + 0.14 * side }, 0.03)) { o.s = 'eat'; if (tick % 14 === 0) biteC(o, car, 0.05); } else o.s = 'walk'; return; }
  }
  if (canMilk(m, 0.25) && tick % 200 === 0 && (o.vf ?? 1) < 0.8 && d < 2) { fed(o, 0.05); milk(m, 0.006); }          // mama
  if ((m.s === 'wait' || m.s === 'stalk' || m.s === 'pounce') && d < 5) { o.s = 'rest'; return; }                       // quieto, mirando cómo se hace
  if (m.s === 'rest' && d < 2.4) {
    if (o.play) { if (amble(grid, o, o.play[0], o.play[1], 0.03, SWIM) || --o.play[2] <= 0) o.play = null; o.s = 'walk'; return; }
    o.s = 'rest'; if (tick % 20 === 0 && rng() < 0.12) { const a = rng() * 6.28, x = m.x + Math.cos(a) * 1.3, y = m.y + Math.sin(a) * 0.9; if (canStep(grid, x, y)) o.play = [x, y, 120]; } return;
  }
  o.play = null; const wet = seaAt(grid, o.x, o.y), T = tagAlong(o, m, tick, rng, WALK, { swims: wet });   // detrás de ella, a su paso (ai/tag-along.js)
  o.s = 'walk'; if (!T.go || T.td < 0.1) return;                          // se quedó mirando algo, o ya está donde quería
  o.tx = T.tx; o.ty = T.ty; if (amble(grid, o, T.tx, T.ty, T.v, SWIM * 1.1, 0.2) === 'wall') goTo(grid, o, m.x, m.y, 0.03, SWIM);
}
export function polarScare(grid, rng, o, from, tick) { attacked(o, from.x, from.y, tick, from.k ?? null); if (!o.mom) quit(o); }

const bear = (grid, rng, f, tick) => labor(f, tick, (f.vf ?? 0.6) + rng() * 0.4 > 0.8 ? 2 : 1);   // la que llega gorda, casi siempre dos
onBirth('polar', (grid, rng, f, tick, k) => { const { x, y, ...at } = cradle(f, k), c = newPolar(rng() < 0.5 ? 'M' : 'F', x, y, rng, { young: true, mom: f, born: tick, vf: 0.8, sz: 0.35, side: k ? 1 : -1, s: 'rest', par: [snap(f), snap(f.mate?.mi ? f.mate : f)], ...at }); grid.critters.push(c); return c; });

// ---- lo suyo, cada uno a su tiempo (ai/growing.js) ----
// El macho encuentra el rastro de una hembra lista y la sigue, a veces días enteros. Andan juntos un tiempo y ella termina aceptándolo o no
// (ielc.libguides.com/sdzg/factsheets/polarbear/reproduction). El cachorro se va cuando se anima, y recién entonces ella vuelve a criar.
const LIFE = 40, bears = grid => onesOf(grid, 'polar').filter(c => c.k === 'polar' && !c.gone), tell = (grid, k) => { (grid.eth ??= {})[k] = (grid.eth[k] ?? 0) + 1; };
const willing = (grid, f, tick, year) => f.toBear == null && !f.lair && ready(f, tick, year, bears(grid).filter(c => !c.young).length / (polarRoom(grid) + 2), { years: 1.9, from: 0.2, to: 0.95 }) && !bears(grid).some(c => c.mom === f);
const wooing = (m, tick) => tick - (m.wooAt ?? -1e9) < DAY * 0.3;           // anda detrás de una: aunque se eche a dormir un rato, no se le olvidó
function lifeStep(grid, o, tick, env) {
  if (o.young) {
    if (o.mom && !letsGo(o, tick, 1.6)) return;
    if (o.mom) { tell(grid, 'osoPolarSeVa'); env.news?.('Un oso polar joven dejó a su madre y se fue a vivir solo'); }
    Object.assign(o, { mom: null, young: false, sz: 1, s: 'walk', t: 0, tx: o.x, ty: o.y }); return;
  }
  if (o.sex !== 'F' || !willing(grid, o, tick, env.year)) return;
  for (const m of bears(grid)) if (m.sex === 'M' && wooing(m, tick) && gap(m, o) < 5) {   // lo tiene al lado: le va cayendo bien, o no
    const P = (o.pals ??= {}), k = m.e ?? 0; P[k] = Math.round(Math.max(0, Math.min(1, (P[k] ?? 0) + (taste1(o, m) - 0.35) * LIFE / DAY * 4)) * 1000) / 1000;
    if (P[k] > 0.5) { o.mate = m; m.want = null; o.bredYear = env.year; delete P[k]; bond(o, m, tick); expect(o, tick); tell(grid, 'osaPolarElige'); return; }   // le toca parir: se va a buscar dónde (nursery.js)
  }
}
function lady(grid, o, tick, year) {                                     // la que dejó un rastro más fresco
  if (o.sex !== 'M' || !adultAt(o, tick, 2)) return null; let best = null, bd = 80;
  for (const f of bears(grid)) if (f.sex === 'F' && !kin(o, f)) { const d = gap(f, o); if (d < bd && willing(grid, f, tick, year)) { bd = d; best = f; } }
  return best;
}
// Una vez por día: si falta uno de los dos, llega otro nadando.
export function polarDay(grid, rng, list, tick, env, cs) {
  const all = list.filter(c => c.k === 'polar' && !c.gone); let news = null;
  const grown = all.filter(c => !c.young), males = grown.filter(c => c.sex === 'M');
  const pups = all.filter(c => c.lair && c.mom && tick - (c.born ?? 0) < DAY).length;
  if (pups) news ??= pups > 1 ? 'Nacieron dos ositos polares: su madre no se mueve de su lado' : 'Nació un osito polar: su madre no se mueve de su lado';
  const C = coldShore(grid), land = C.land.length ? C.land : C.ice, F = grown.some(c => c.sex === 'F'), seals = list.filter(c => c.k === 'seal' && !c.gone).length;
  if (C.size >= ENOUGH && seals >= 4 && (!F || !males.length) && grown.length < polarRoom(grid) && tick - (cs.polarIn ?? -1e9) > 6 * DAY) {
    cs.polarIn = tick; const i = land[Math.floor(rng() * land.length)], p = seaBy(grid, i % grid.w, (i / grid.w) | 0, 3) ?? [i % grid.w + 0.5, ((i / grid.w) | 0) + 0.5];
    list.push(newPolar(F ? 'M' : 'F', p[0], p[1], rng, { born: tick - Math.floor((2 + rng() * 4) * YEAR), vf: 0.7 })); news ??= 'Llegó nadando un oso polar a la costa helada';
  }
  return news;
}
export function initPolars(grid, rng, list, tick) {
  const C = coldShore(grid), land = C.isle.length > 8 ? C.isle : C.land.length ? C.land : C.ice; if (C.size < ENOUGH) return;
  for (let k = 0; k < Math.min(2, polarRoom(grid)); k++) { const i = land[Math.floor((k + 0.3 + rng() * 0.4) / 2 * land.length)]; list.push(newPolar(k ? 'M' : 'F', i % grid.w + 0.5, ((i / grid.w) | 0) + 0.55, rng, { born: tick - Math.floor((2 + rng() * 4) * YEAR), vf: 0.85 })); }
}
export function releasePolar(grid, x, y, rng, tick) {
  const near = onesOf(grid, 'polar').filter(c => c.k === 'polar' && !c.gone && !c.young), sex = near.filter(c => c.sex === 'F').length <= near.filter(c => c.sex === 'M').length ? 'F' : 'M';
  grid.critters.push(newPolar(sex, x + 0.5, y + 0.55, rng, { vf: 0.75, born: tick - Math.floor(3 * YEAR) }));
  return coldShore(grid).size < ENOUGH ? 'Un oso polar: caza focas en la costa nevada y en la isla de hielo, y acá no hay. Va a comer lo que encuentre muerto' : `${sex === 'F' ? 'Una osa' : 'Un oso'} polar: espera quieto al borde del agua a que se asome una foca`.replace('osa polar: espera quieto', 'osa polar: espera quieta');
}

// ---- la ficha ----
export function polarDoing(grid, c) {
  const kin = nurseryText(c, grid.tickNow ?? 0); if (kin && c.s !== 'eat' && c.s !== 'stalk' && c.s !== 'pounce') return kin;
  if (c.trip && c.s === 'walk') return tripLabel(c);
  if (seaAt(grid, c.x, c.y)) return 'nadando por el mar';
  if (c.young && c.mom) return c.s === 'eat' ? 'comiendo de lo que cazó su madre' : dozing(c) ? 'durmiendo al lado de su madre' : c.s === 'rest' ? 'mirando lo que hace su madre' : c.dawdle > (grid.tickNow ?? 0) ? 'mirando algo que le llamó la atención' : 'siguiendo a su madre';
  const f = c.sex === 'F';
  if (iceOf(grid, c) && (c.s === 'wait' || c.s === 'rest')) return c.s === 'wait' ? `${f ? 'quieta' : 'quieto'} en el borde del hielo, esperando que se asome una foca` : `${dozing(c) ? 'durmiendo' : f ? 'echada' : 'echado'} arriba del hielo`;
  return { wait: `${f ? 'quieta' : 'quieto'} al borde del agua, esperando que se asome una foca`, stalk: `${f ? 'agachada' : 'agachado'}, arrimándose despacio`, pounce: '¡saltando sobre su presa!', eat: 'comiendo', took: 'con una foca que acaba de cazar', scav: 'siguiendo el olor de un animal muerto', rest: dozing(c) ? `durmiendo ${f ? 'echada' : 'echado'} en el suelo` : `${f ? 'echada' : 'echado'}: descansa mucho para no gastar energía` }[c.s] ?? (c.go === 'edge' ? 'yendo al borde del agua a esperar focas' : 'caminando por la costa');
}
export function polarInfo(grid, c) {
  const own = grid._w ? killText(grid._w, c, c.x, c.y, grid.tickNow ?? 0, c.sex === 'F') : '';
  return `<strong>${c.young ? 'Osito polar' : c.sex === 'F' ? 'Osa polar' : 'Oso polar'}</strong>${polarDoing(grid, c)}${own ? ` · ${own}` : ''} · Come focas: las espera en el borde del agua o se arrima cuando descansan, y muchas veces se le escapan. También come pingüinos y animales muertos. Nada muy bien y vive solo; la osa cría uno o dos cachorros`;
}
