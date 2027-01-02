// La Divinidad en el simulador de peleas: los poderes que van sobre un ser vivo (o un muerto). Los del clima, las bombas y el terreno son los de siempre (main.js: arenaStep).
// En la pelea no corren los sistemas del mundo, así que acá está lo que cada poder hace mientras pelean. Todos valen antes de empezar, en el medio y cuando ya terminó:
// · Revivir: el que cayó vuelve a pelear por su bando. · Zombie: en unos segundos se convierte, y desde ahí es de un bando más, los Zombies, que va contra todos y contagia al morder.
// · Inmunidad: no se puede contagiar. · Mutágeno: el que puede mutar lo hace en el lugar y sigue peleando; a los demás los enferma: caen, se retuercen, y pelean débiles. · Antídoto: el zombie vuelve a su bando y el mutante a como era.
// · Peste: lo debilita, lo va gastando y se contagia al que tenga cerca, sea del bando que sea; algunos se curan.
// · Susurro: una orden para uno solo. Siempre obedece (regla del dueño). ORDERS.
// Si alguno deja dos bandos en pie después del final, la pelea sigue (reopen, en arena.js).
import { SPECIES } from '../data/species.js';
import { burst } from '../core/fx.js';
import { zombify, infectZ, turn, cureZ, immunize } from './zombie.js?v=948';
import { revert, morphTick } from './mutagen.js?v=948';
import { comeBack } from './person-mutant.js?v=948';
import { change as krakenChange } from './kraken.js?v=948';
import { change as batChange } from './camazotz.js?v=948';
import { cureTox, dropTox, lethalNow, mutagen } from './mutagen-sick.js?v=948';
import { cureIll, sicken, plagued } from './plague.js?v=948';
import { deadAt, revive } from './revive.js?v=948';
import { COLOSO_JOBS, thud } from '../ai/coloso.js?v=948';

export const ZOMBIES = 6;                                                  // su lugar en BANDS (arena.js)
export const ORDERS = { go: 'Andá a un lugar', hit: 'Atacá a ese', brave: '¡Con todo, sin miedo!', hold: 'Quedate donde estás', run: 'Escapate', free: 'Hacé lo que quieras' };
const DOING = { go: 'va para allá', hit: 'va por ese', brave: 'pelea sin miedo', hold: 'se queda en su lugar', run: 'se escapa', free: 'vuelve a decidir solo' };
export const orderText = f => f.order ? { say: ORDERS[f.order.k], text: `Te hizo caso: ${f.order.done ? 'ya está' : DOING[f.order.k]}` } : null;

const holder = (w, f) => (f.c ? f.c : w.get(f.e, 'Brain')), target = f => (f.c ? (f.bug ? { b: f.c } : { c: f.c }) : { e: f.e }), keyFor = f => f.c ?? f.e;
export const zedOf = (w, f) => !!holder(w, f)?.mad?.z;
const clear = f => { f.foe = f.spot = f.after = f.order = null; f.shot = false; f.land = -1; f.flee = f.hide = false; f.ride = f.grip = f.song = f.ray = f.breath = f.lob = null; f.slam = 0; f.think = 0; };
const work = (w, f) => { if (!f.c) w.get(f.e, 'Brain').job = { type: 'Arena' }; };

// ---- zombie ----
const SOON = 60, BITTEN = 110;                                             // cuánto tarda en convertirse: el que tocó quien juega, y el mordido
export function giveZ(w, grid, f, tick) {
  const r = zombify(w, grid, target(f), tick); if (r === 'ok') holder(w, f).zv.end = tick + SOON; return r;
}
export function bitten(ctx, f, o) {                                        // un zombie lo mordió
  if (o.dead || o.zed) return;
  if (ctx.rng() < (o.bug && !f.bug ? 0.6 : 0.42) && infectZ(ctx.w, ctx.grid, keyFor(o), ctx.tick) === 'ok') { holder(ctx.w, o).zv.end = ctx.tick + BITTEN; const p = ctx.T.at(ctx.w, o); burst(p.x, p.y - 0.3, 'rot'); }
}
// Lo dejaron sin fuerzas: en vez de morir se levanta zombie. Devuelve si pudo.
export function falls(ctx, o) { const b = holder(ctx.w, o); return !o.zed && !!b && !b.zimm && rise(ctx, o); }
function rise(ctx, f) {
  const { w, grid, tick, A, T } = ctx, b = holder(w, f);
  if (f.c) f.c.vh = Math.max(0.05, f.c.vh ?? 0); else { const h = w.get(f.e, 'Health'); h.hp = Math.max(1, h.hp); }
  if (b.morph || !turn(w, grid, keyFor(f), tick)) return false;
  clear(f); f.was ??= f.side; f.side = ZOMBIES; f.zed = true; f.ill = f.tox = null; f.dose = 0; f.tired = 0; f.stun = b.mad.rise = tick + 34; if (f.c) f.c.mad.o = null; work(w, f); T.fit(w, grid, f); A.tally[ZOMBIES].all++;
  return true;
}
export function immune(w, grid, f, tick) { return immunize(w, grid, target(f), tick); }

// ---- mutágeno y antídoto ----
export function morph(w, grid, f, tick) {
  if (f.zed) return 'zombie';
  const small = !!f.c, r = mutagen(w, grid, target(f), tick);
  if (r === 'enferma') { clear(f); f.tox = { at: tick, next: tick + 150, bad: ((f.luck * 5 + tick) % 89) / 89 < lethalNow(w, keyFor(f)) }; holder(w, f).tox.fit = f.stun = tick + 70; work(w, f); }
  if (r !== 'ok') return r;
  if (small && !f.c.kr) { f.c = f.pt = null; f.how = null; }
  clear(f); f.morph = true; f.stun = 0; return r;
}
export function antidote(w, grid, f, tick, A, T) {
  const b = holder(w, f), was = f.zed, i = cureIll(w, grid, target(f), tick), t = cureTox(w, grid, target(f)), z = cureZ(w, grid, null, target(f), tick), m = f.c && !f.c.kr ? 'nada' : revert(w, grid, target(f), tick);
  if (was && z) {
    clear(f); f.zed = false; if (f.side === ZOMBIES) A.tally[ZOMBIES].all--; f.side = f.was; f.was = undefined; if (f.c) f.c.mad = undefined; f.stun = 0; work(w, f); T.fit(w, grid, f);
  }
  if (m === 'vuelve') { clear(f); f.morph = true; }
  if (i) f.ill = null;
  if (t) { f.tox = null; f.stun = Math.min(f.stun, tick); }
  if (i || t || z || m === 'vuelve') { const p = T.at(w, f); for (let n = 0; n < 7; n++) burst(p.x + (n % 3 - 1) * 0.3, p.y + 0.2 - (f.c?.z ?? 0) - n * 0.1, 'antidote'); }
  return z ? (m === 'vuelve' ? 'zm' : 'z') : m === 'vuelve' ? 'm' : t ? 't' : i ?? m;
}
// Creciendo o achicándose. true: este paso fue de eso.
function changing(ctx, f) {
  const { w, grid, tick, rng, T } = ctx;
  if (f.c?.kr) {                                                           // el pulpo: cambia sin dejar de ser del mar (kraken.js)
    f.wx = f.wy = 0; f.spot = f.foe = null; f.land = -1; ctx.A.hitAt = tick; if (f.c.kr.morph) (f.c.k === 'camazotz' ? batChange : krakenChange)({ w, grid, rng, c: f.c, tick }); if (f.c.kr?.morph) return true;
    f.morph = false; f.kind = f.unit = f.c.k; T.fit(w, grid, f); f.next = tick + 10; return true;
  }
  const b = w.get(f.e, 'Brain');
  if (!b?.morph) { f.morph = false; work(w, f); T.fit(w, grid, f); return false; }
  if (b.job?.type !== 'Morph') { b.job = { type: 'Morph', t: 0 }; w.get(f.e, 'Mover').path = []; }
  COLOSO_JOBS.Morph.step(ctx, f.e, b.job); f.wx = f.wy = 0; f.spot = f.foe = null; f.land = -1; ctx.A.hitAt = tick;
  const was = b.mutant, r = morphTick(w, f.e, tick, rng); if (!r) return true; if (r.back && was?.human) comeBack(w, grid, null, f.e, was);
  f.morph = false;
  if (r.crit) { if (r.crit.k === 'spider') (grid.bugs ??= []).push(r.crit); else grid.critters.push(r.crit); f.c = r.crit; f.pt = null; f.kind = f.unit = r.crit.k; } else { f.kind = f.unit = w.get(f.e, 'Species').id; const p = T.at(w, f); if (r.grown) { thud(grid, p.x, p.y, 3); burst(p.x, p.y, 'dust', rng); } }
  work(w, f); T.fit(w, grid, f); f.next = tick + 10; return true;
}

// ---- la peste ----
const FALLS = { bigfoot: 0.2, coloso: 0.08, dog: 0.2, wolf: 0.25, bear: 0.2, polar: 0.2 };   // los que casi siempre se salvan; los demás, la mitad
export function giveIll(w, grid, f, tick) {
  if (f.zed || !f.c && !w.has(f.e, 'Brain')) return 'nada'; const r = sicken(w, grid, target(f), tick);
  if (r === 'ok') f.ill = { at: tick, sev: 0.3, bad: ((f.luck * 7 + tick) % 97) / 97 < (FALLS[f.kind] ?? 0.5) }; return r;
}
const mark = (w, f, sev) => { const s = f.c ? null : w.get(f.e, 'Sick'), v = (f.c ? f.c.vt : w.get(f.e, 'Vital'))?.ill; if (s?.kind === 'peste') s.severity = sev; else if (v?.k === 'peste') v.sev = sev; };
export function healIll(w, f) { f.ill = null; if (!f.c && w.get(f.e, 'Sick')?.kind === 'peste') w.remove(f.e, 'Sick'); const v = f.c ? f.c.vt : w.get(f.e, 'Vital'); if (v?.ill?.k === 'peste') { v.ill = null; (v.imm ??= {}).peste = 1e12; } if (!f.c && w.has(f.e, 'Person')) w.add(f.e, 'Immune', { until: 0, ...w.get(f.e, 'Immune'), peste: 1e12 }); }
function fever(ctx, f, live) {                                             // cada 20 pasos
  const { w, grid, tick, rng, T } = ctx, I = f.ill, u = tick - I.at, p = T.at(w, f);
  I.sev = Math.max(0, Math.min(1, I.sev + (u < 600 || I.bad ? 0.022 : -0.05))); if (!I.sev) { healIll(w, f); return false; } mark(w, f, I.sev);
  if (rng() < 0.3) burst(p.x, p.y - 0.4, 'miasma');
  for (const o of live) if (o !== f && !o.dead && !o.zed && !o.ill && !o.bug && Math.abs(T.at(w, o).x - p.x) < 1.6 && Math.abs(T.at(w, o).y - p.y) < 1.4 && rng() < 0.05 + I.sev * 0.05) giveIll(w, grid, o, tick);
  if (I.bad || (f.hp ?? f.max) > f.max * 0.3) return T.hurt(ctx, f, f.max * 0.016 * I.sev, null, 'peste'); return false;
}
// El Mutágeno en el que no puede mutar, a las apuradas: un ataque cada tanto, y se va gastando. El fuerte se repone y le queda la marca; al débil lo mata.
function writhing(ctx, f) {
  const { w, tick, T } = ctx, b = holder(w, f), X = b.tox, I = f.tox, u = tick - I.at; if (!X) { f.tox = null; return false; }
  X.sev = I.bad ? Math.min(1, 0.35 + u / 1200) : u < 500 ? 0.35 + u / 1400 : X.sev - 0.025; const v = f.c ? f.c.vt : w.get(f.e, 'Vital'), s = f.c ? null : w.get(f.e, 'Sick');
  if (X.sev <= 0.05) { dropTox(w, keyFor(f), b); b.stain = 1; f.tox = null; return false; }
  if (v?.ill?.k === 'mutageno') v.ill.sev = X.sev; if (s?.kind === 'mutageno') s.severity = X.sev;
  if (tick >= I.next && X.sev > 0.25) { X.fit = f.stun = tick + 45; I.next = tick + 160 + f.luck % 60; f.land = -1; f.grip = null; }
  if (I.bad || (f.hp ?? f.max) > f.max * 0.35) return T.hurt(ctx, f, f.max * 0.017 * X.sev, null, 'mutágeno'); return false;
}
export const weak = f => (f.ill ? 1 - f.ill.sev * 0.45 : 1) * (f.tox ? 0.6 : 1);               // cuánto le queda de fuerza y de piernas

// ---- revivir ---- d: lo que devolvió deadAt. Devuelve el que volvió a pelear, o por qué no.
export const bodyOf = (A, d) => A.list.find(f => f.dead && (d.c ? f.c === d.c : f.body === d.e || !f.c && f.e === d.e)) ?? null;
export { deadAt };
export function back(w, grid, A, d, tick, T) {
  const f = bodyOf(A, d); if (!f || !d.soul) return null;
  const o = revive(w, grid, null, d, tick); if (!o) return null;
  clear(f); f.dead = false; f.stun = 0; f.dose = 0; f.by = null; f.ill = f.tox = null; f.morph = false; f.tired = 0.3; f.body = null; f.run0 = 0;
  if (f.zed) { f.zed = false; A.tally[ZOMBIES].all--; f.side = f.was; f.was = undefined; }
  if (o.c) { f.c = o.c; f.e = o.c.e; f.pt = null; o.c.vh = Math.max(o.c.vh, 0.6); } else { f.e = o.e; const h = w.get(o.e, 'Health'); h.hp = Math.max(h.hp, h.max * 0.6); f.kind = f.arm || w.has(o.e, 'Person') ? 'human' : w.get(o.e, 'Species').id; if (f.kind !== 'human') f.unit = f.kind; }
  if (w.has(f.e, 'Bow') && w.get(f.e, 'Bow').arrows < 6) w.get(f.e, 'Bow').arrows = 12;
  work(w, f); T.fit(w, grid, f); f.hp = f.c ? f.c.vh * f.max : w.get(f.e, 'Health').hp; return f;
}

// ---- susurro ----
export function tell(w, f, k, at, tick) {
  if (f.dead || f.zed) return false;
  f.order = k === 'free' ? null : { k, at: tick, ...at }; f.flee = f.hide = false; f.foe = f.spot = f.after = null; f.think = 0; f.heart = 0; if (k === 'brave') f.tired = 0;
  if (k === 'run') { f.flee = true; f.ran = tick; f.way = null; }
  const p = f.c ?? w.get(f.e, 'Position'); burst(p.x, p.y - 0.5 - (f.c?.z ?? 0), 'grace'); return true;
}
// Lo que le mandaron, antes de lo que haría solo. true: este paso ya está.
export function obey(ctx, f, p, job) {
  const O = f.order, { w, tick, T } = ctx; if (!O || O.done) return false;
  if (O.k === 'run') { if (!f.flee) { f.flee = true; f.ran = tick; f.way = null; } return false; }
  f.flee = false;
  if (O.k === 'hit') { if (O.t.dead || O.t.side === f.side) { f.order = null; return false; } f.foe = O.t; f.think = tick + 30; f.after = O.t.flee ? O.t : null; return false; }
  if (O.k !== 'go') return false;
  const dx = O.x - p.x, dy = O.y - p.y, d = Math.hypot(dx, dy); O.best = Math.min(O.best ?? d, d); if (d < O.best + 0.05 && d === O.best) O.near = tick;
  if (d < 0.5 + f.a * 0.5 || tick - (O.near ?? tick) > 80) { O.done = true; return false; }   // llegó, o más cerca no puede
  f.land = -1; f.spot = f.foe = null; f.shot = false; f.grip = null; f.wx = dx; f.wy = dy; f.dash = true; if (f.how === 'fly') f.up = f.K.high; if (f.how === 'swim' || f.how === 'fly') f.mode = 'off'; else T.pose(ctx, f, job, false); return true;
}

// ---- cada paso ---- Va antes de que cada uno decida. Devuelve los que siguen vivos.
export const inShip = (w, f) => (f.c ? f.c.aloft : w.get(f.e, 'Mover')?.aloft)?.by === 'nave';
export function fate(ctx, live) {
  const { w, tick } = ctx; let lost = false;
  for (const f of live) {
    if (f.dead) continue; const b = holder(w, f); if (!b) continue;
    if (!f.c && b.job?.type !== 'Arena' && !b.morph) work(w, f);           // volvió de la nave, o de un susto
    if (!f.c) { b.asleep = f.zed && tick < b.mad.rise; }
    if (inShip(w, f)) { ctx.A.hitAt = tick; clear(f); continue; }
    if (f.morph || b.morph || b.kr?.morph) { f.busyMorph = changing(ctx, f); continue; } f.busyMorph = false;
    if (b.zv && !f.zed && tick >= b.zv.end) rise(ctx, f);
    if (f.zed) b.mad.foe = f.foe && !f.foe.dead ? f.foe.e : null;
    if (f.ill && (tick + f.luck) % 20 === 0 && fever(ctx, f, live)) lost = true;
    if (f.tox && !f.dead && (tick + f.luck) % 20 === 10 && writhing(ctx, f)) lost = true;
  }
  return lost ? live.filter(f => !f.dead) : live;
}
