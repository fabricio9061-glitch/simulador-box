// El simulador de peleas: los que pelean nadando o volando (arena.js tiene a los que pelean parados).
// No van de costado, uno frente al otro: el agua y el aire son abiertos, así que se acercan desde cualquier lado, pegan, siguen de largo y dan la vuelta.
// Cómo pelea cada uno, y de dónde salió:
// · Tiburón: un mordisco fuerte y se aparta; deja que el otro se desangre y vuelve (wildlifeonline.me.uk/articles/view/shark-attack).
// · Orca: embiste. Al tiburón lo da vuelta panza arriba, y así queda paralizado un rato; van varias contra el mismo (frontiersin.org, 3 nov 2025, golfo de California).
// · Águila: cae en picada con las garras; a lo que puede sujetar se le prende y lo aguanta aleteando (en.wikipedia.org/wiki/Dietary_biology_of_the_golden_eagle).
//   Arriba no la alcanza nadie sin arco; abajo, sí. Subir cansa, y cuando no le da más el aire se posa a descansar.
// · Ballena: no persigue: al que se le arrima le da un coletazo. Cocodrilo y pulpo: agarran y no sueltan.
// Fuera de su lugar cada uno la pasa mal: el tiburón, la orca y la ballena en tierra quedan varados; al de tierra en el agua le cuesta moverse y pegar.
import { hash } from '../core/rng.js';
import { burst } from '../core/fx.js';
import { swimBlow, swimAim } from './swim-blows.js';
import { KIN, kinOf } from './arena-kin.js?v=936';

// a: medio largo · run: casillas por paso a toda velocidad · turn: cuánto dobla por paso (radianes) · every: cada cuánto ataca
const SWIM = {
  shark: { a: 0.7, run: 0.105, turn: 0.13, every: 28 }, orca: { a: 1.05, run: 0.115, turn: 0.11, every: 36 }, whale: { a: 2.1, run: 0.05, turn: 0.03, every: 45 },
  seal: { a: 0.36, run: 0.1, turn: 0.22, every: 22 }, leopard: { a: 0.55, run: 0.105, turn: 0.18, every: 24 }, penguin: { a: 0.16, run: 0.11, turn: 0.28, every: 18 }, caiman: { a: 0.62, run: 0.075, turn: 0.13, every: 30 },
  seaotter: { a: 0.24, run: 0.07, turn: 0.25, every: 20 }, axolotl: { a: 0.12, run: 0.04, turn: 0.25, every: 24 }, octopus: { a: 0.18, run: 0.06, turn: 0.3, every: 24 },
};
// high: a qué altura da vueltas · pace: lo que cansa cada bajada
const FLY = {
  eagle: { a: 0.2, run: 0.15, turn: 0.17, every: 40, high: 2, puff: 0.05 }, owl: { a: 0.17, run: 0.12, turn: 0.2, every: 38, high: 1.6, puff: 0.05 }, vulture: { a: 0.22, run: 0.11, turn: 0.14, every: 48, high: 2, puff: 0.06 },
  heron: { a: 0.2, run: 0.09, turn: 0.15, every: 42, high: 1.4, puff: 0.08 }, parrot: { a: 0.13, run: 0.12, turn: 0.24, every: 34, high: 1.5, puff: 0.06 }, fairy: { a: 0.1, run: 0.1, turn: 0.26, every: 34, high: 1.2, puff: 0.03 }, toucan: { a: 0.12, run: 0.1, turn: 0.22, every: 36, high: 1.4, puff: 0.07 },
};
const ASHORE = { shark: 0.004, orca: 0.004, whale: 0.002, axolotl: 0.006, octopus: 0.012, seaotter: 0.035 };   // lo que se mueven en tierra
const STUCK = new Set(['shark', 'orca', 'whale']), CLINGS = new Set(['eagle', 'owl', 'caiman', 'octopus']);
export const SEAGOING = new Set(['shark', 'orca', 'whale', 'octopus', 'seaotter', ...Object.keys(KIN).filter(k => KIN[k].sea)]);              // los que solo valen algo en el agua (para la pantalla de armar la pelea)
const GASP = { shark: 2400, axolotl: 2600, octopus: 2600, orca: 4500, whale: 4500 };       // los pasos que aguantan fuera del agua
export const LOW = 0.75;                                                    // hasta esta altura lo alcanza uno parado en el suelo
const MUTANTS = new Set(['sobek', 'atomo', 'coloso', 'aracne', 'lobizon', 'engendro', 'raigon', 'amasijo', 'encono', 'socavon']);                               // en el agua pegan igual que en tierra (ai/mutant-swim.js)
const EDGE = 5, FEET = 0.35, PI = Math.PI;

const swimOf = k => SWIM[k] ?? KIN[k]?.swim, flyOf = k => FLY[k] ?? KIN[k]?.fly, stuck = k => STUCK.has(k) || !!KIN[k]?.dry, clings = f => CLINGS.has(f.kind) || !!kinOf(f)?.clings;
export const longOf = (kind, sea) => flyOf(kind)?.a ?? (sea || stuck(kind) ? swimOf(kind)?.a : null) ?? null;
// Cómo se mueve en este campo. swim y fly: acá. float: uno de tierra, nadando como puede. stuck: varado.
export function setWay(f, sea) {
  const S = swimOf(f.kind), F = flyOf(f.kind);
  if (F || (sea && S)) {
    f.how = F ? 'fly' : 'swim'; f.K = F ?? S; f.run = f.K.run; f.pace = f.K.every; f.mode = 'in'; f.turn = f.luck % 2 ? 1 : -1; f.stun = 0; f.b = f.a * 0.62;
  } else if (sea) { f.how = 'float'; f.run = Math.max(0.012, f.run * (f.kind === 'otter' ? 1 : f.kind === 'polar' ? 0.55 : MUTANTS.has(f.kind) ? 0.7 : 0.36)); if (f.kind !== 'otter' && f.kind !== 'crab' && !MUTANTS.has(f.kind)) f.hit *= f.arm === 'thrust' ? 0.7 : 0.5; f.bow = false; }
  else if (ASHORE[f.kind] || stuck(f.kind)) { f.how = stuck(f.kind) ? 'stuck' : null; f.run = ASHORE[f.kind] ?? 0.004; if (f.how) { f.hit *= 0.15; f.pace *= 2; } }
  else f.hit *= kinOf(f)?.ashore ?? 1;
  f.wide = f.how === 'swim' ? 1 : f.wide;
}
export const inBounds = (grid, x, y) => x > EDGE && y > EDGE && x < grid.w - EDGE && y < grid.h - EDGE;
export const TOUGH = new Set(['shark', 'orca', 'whale']);                   // la piel de lija y la grasa: a uno mucho más chico le cuesta más lastimarlos
export const free = f => f.how === 'swim' || f.how === 'fly';
export const highUp = f => f.how === 'fly' && f.c.z > LOW;
const flat = (p, q) => Math.hypot(q.x - p.x, q.y - p.y);
const headOf = f => Math.atan2(f.c.hy ?? 0, f.c.hx ?? f.c.face ?? 1);
const facing = (f, p, q) => { const a = headOf(f), d = flat(p, q) || 1; return ((q.x - p.x) * Math.cos(a) + (q.y - p.y) * Math.sin(a)) / d; };
const touch = (f, t) => f.a * 0.85 + (t.how === 'swim' ? t.a * 0.6 : t.a * 0.7) + 0.08;

// ---- qué hace en este paso ---- T: lo que presta arena.js ({ at, choose, strike, hide, hurt })
export function freeAct(ctx, f, foes, claims, p, T) {
  const { w, tick, rng } = ctx;
  if (tick < f.stun) { f.grip = null; f.mode = 'off'; f.wx = f.wy = 0; return; }   // panza arriba: no puede nada
  if (!f.foe || f.foe.dead || (f.foe.flee && f.after !== f.foe) || (tick >= f.think && !f.grip)) T.choose(ctx, f, p, foes, claims);
  const t = f.foe; f.after = t?.flee ? t : null;
  if (!t) { f.mode = 'idle'; f.grip = null; return; }
  if (f.kind === 'orca' || kinOf(f)?.pack) t.packAt = tick;
  const q = T.at(w, t);
  if (f.how === 'fly') flyStep(ctx, f, t, p, q, foes, T); else swimStep(ctx, f, t, p, q, foes, T);
}
const go = (f, x, y, dash) => { f.wx = x; f.wy = y; f.dash = dash; };
// Da una vuelta alrededor del otro, a distancia R, mientras toma aire.
function circle(f, p, q, R, dash) {
  const a = Math.atan2(p.y - q.y, p.x - q.x) + f.turn * 0.75; go(f, q.x + Math.cos(a) * R - p.x, q.y + Math.sin(a) * R - p.y, dash);
}
const rest = (ctx, f) => ctx.tick + Math.round(f.pace * (0.85 + ctx.rng() * 0.4) * (1 + f.tired * 0.8));
const force = (ctx, f, t, T) => f.hit * (0.65 + 0.7 * ctx.rng()) * (1 - f.tired * 0.3) * T.hide(f, t);
const lead = (f, p, q, t) => { const k = Math.min(10, flat(p, q) / f.run * 0.6); return [q.x + (t.vx || 0) * k - p.x, q.y + (t.vy || 0) * k - p.y]; };

function swimStep(ctx, f, t, p, q, foes, T) {
  const { tick, rng } = ctx, d = flat(p, q), R = touch(f, t), up = highUp(t);
  if (f.grip) { clinging(ctx, f, t, p, q, R, T); return; }
  if (f.kind === 'whale') {                                                 // no persigue: se corre despacio y al que tiene encima le da con la cola
    if (tick >= f.next && d < f.a + t.a * 0.6 + 0.5 && !up) { tail(ctx, f, p, foes, T, f.a + 0.6, 4); return; }
    if (d > f.a + 2) go(f, q.x - p.x, q.y - p.y, false); else { const a = headOf(f) + f.turn * 0.4; go(f, Math.cos(a), Math.sin(a), false); } return;
  }
  if (up) { circle(f, p, q, 1.4 + f.a, false); return; }                    // vuela: lo espera abajo
  if (f.mode !== 'in') {
    if (tick >= f.next && (d > R + 0.7 || tick > f.next + 30)) f.mode = 'in';
    else { circle(f, p, q, R + 1.1 + f.a, tick < f.next - f.pace * 0.6); return; }
  }
  const [x, y] = lead(f, p, q, t); go(f, x, y, d < 7); if (d < R + 0.9 && facing(f, p, q) > 0.2) swimAim(f.c, t.c ?? t.e, q, tick);
  if (d > R) return;
  if (facing(f, p, q) < 0.35) { f.mode = 'off'; f.next = Math.max(f.next, tick + 14); return; }   // le quedó atrás: toma distancia y vuelve
  if (tick < f.next) return;
  const nimble = kinOf(t)?.nimble ?? (t.a < f.a * 0.5 ? 0.12 : 0); f.next = rest(ctx, f); f.tired = Math.min(1, f.tired + 0.02); f.mode = 'off'; f.bit = tick;
  if (f.kind === 'orca' && t.a < 0.45 && rng() < 0.4) { tail(ctx, f, p, foes, T, f.a + 0.5, 3); return; }   // a los chicos, de a varios, con la cola
  swimBlow(f.c, t.c ?? t.e, q, tick);                                      // se lo ve tirarse aunque no llegue a pegarle
  if (rng() > 0.9 - nimble - f.tired * 0.15) return;
  const dmg = force(ctx, f, t, T) * (tick < t.stun ? 1.8 : f.kind === 'shark' && f.sp > f.run * 0.75 ? 1.6 : 1);   // panza arriba no se puede cubrir; el tiburón que llega a toda velocidad muerde más hondo
  if (clings(f) && t.a < f.a * 2.6 && rng() < 0.65) { f.grip = { until: tick + 22 + Math.floor(rng() * 20) }; if (f.kind === 'caiman') swimBlow(f.c, t.c ?? t.e, q, tick, 'grab'); }
  T.strike(ctx, f, t, dmg, f.kind === 'orca' ? 0.45 : t.a < f.a ? 0.2 : 0.05); burst(q.x, q.y + FEET, 'splash', rng);
  if (t.dead) return;
  if (f.kind === 'shark') { t.dose = Math.min(60, t.dose + dmg * 0.3); t.poisoner = f; }   // la herida sigue sangrando
  if (f.kind === 'orca' && t.kind === 'shark' && t.how === 'swim' && rng() < 0.4) t.stun = tick + 45 + Math.floor(rng() * 40);
}
// El coletazo: les da a varios de los que tiene cerca y los deja mareados. La ballena, al que tiene justo adelante, lo aparta con la cabeza (render/swim-gestures.js).
function tail(ctx, f, p, foes, T, reach, most) {
  const { w, tick, rng } = ctx; let n = 0, hot = null; if (f.kind !== 'whale' || !f.foe || facing(f, p, T.at(w, f.foe)) < 0.32) f.slap = tick + 14; f.next = rest(ctx, f); f.mode = 'off'; f.tired = Math.min(1, f.tired + 0.02);
  for (const o of ctx.crowd.within(p, reach + 2, f.side)) {
    if (n >= most) break; if (o.dead || highUp(o)) continue;
    const q = T.at(w, o); if (flat(p, q) > reach + o.a * 0.6) continue; n++; if (!hot || o === f.foe) swimBlow(f.c, (hot = o).c ?? o.e, q, tick, f.kind === 'whale' ? null : 'tail');
    burst(q.x, q.y + FEET, 'splash', rng); if (rng() > 0.78) continue;
    T.strike(ctx, f, o, force(ctx, f, o, T) * 0.7, 0.4); if (!o.dead) { o.next = Math.max(o.next, tick + 18); if (o.how === 'swim' && o.a < f.a * 0.8) o.stun = Math.max(o.stun, tick + 12); }
  }
}
// Prendido: va pegado al otro y aprieta de a ratos. Se suelta cuando se cansa, cuando lo lastiman mucho o cuando el otro cae.
function clinging(ctx, f, t, p, q, R, T) {
  const { tick, rng } = ctx, G = f.grip; G.hp ??= f.hp;
  if (tick >= G.until || G.hp - f.hp > f.max * 0.25 || flat(p, q) > R + 0.5) { f.grip = null; f.mode = 'off'; f.next = rest(ctx, f); return; }
  if (f.kind === 'caiman') {                                                // lo tiene en la punta de las fauces, no debajo de la panza
    const d = flat(p, q) || 1, dx = (q.x - p.x) / d, dy = (q.y - p.y) / d, off = d - f.a * 0.95 - t.a * 0.35; f.hold = Math.max(0, off); go(f, dx, dy, true);
    if (off < 0) { f.kx += dx * Math.max(-0.05, off * 0.25); f.ky += dy * Math.max(-0.05, off * 0.25); }
  } else go(f, q.x - p.x, q.y - p.y, true);
  f.held = true; if (f.kind === 'caiman' && (G.until - tick) % 13 === 0) swimBlow(f.c, t.c ?? t.e, q, tick, 'grab');   // prendido, vuelve a girar
  if ((tick - G.until) % 6 === 0) { T.meet(ctx, t, f); if (f.dead) return; T.strike(ctx, f, t, force(ctx, f, t, T) * 0.4, 0.02); if (!t.dead && t.max < f.max * 1.3) t.next = Math.max(t.next, tick + 5); }   // al chico, apretado, casi no lo deja pegar
}

function flyStep(ctx, f, t, p, q0, foes, T) {
  const big = f.bug && t.a > f.a * 2.2 && t.how !== 'fly', u = f.luck % 97 / 97 * 2 * PI, q = big ? { x: q0.x + Math.cos(u) * t.a * 0.9, y: q0.y + Math.sin(u) * t.a * 0.35 } : q0;   // a uno grande el insecto le busca su propio pedazo de piel
  const { w, tick, rng } = ctx, c = f.c, d = flat(p, q), K = f.K, tz = t.how === 'fly' ? t.c.z : big ? (f.luck % 53) / 53 * Math.min(0.6, t.arm ? 0.6 : t.a) : 0; f.up = K.high;
  if (f.grip) { f.up = Math.max(0.3, tz); clinging(ctx, f, t, p, q, touch(f, t) + 0.1, T); return; }
  if (f.mode === 'perch') {                                                 // sin aire: posado, lejos si puede
    let near = Infinity; for (const o of ctx.crowd.within(p, 5, f.side)) if (!o.dead && !highUp(o)) near = Math.min(near, flat(p, T.at(w, o)));
    if (f.tired < 0.25 || (near < 1.7 && f.tired < 0.97)) { f.mode = 'off'; f.next = tick + 12; }
    else if (near < 4 && c.z > 0.05) { f.up = 0.9; go(f, p.x - q.x, p.y - q.y, false); return; }
    else { f.up = 0; f.wx = f.wy = 0; return; }
  }
  if (f.tired > 0.85 && f.mode !== 'in') { f.mode = 'perch'; return; }
  if (f.mode !== 'in') {                                                    // da vueltas arriba, eligiendo el momento
    if (tick >= f.next && c.z > K.high * 0.7) f.mode = 'in'; else { circle(f, p, q, Math.max(1.9, big ? 0 : touch(f, t) + 1.1) + (f.luck % 5) * 0.25, false); return; }   // entre dos grandes, más lejos: si da vueltas a la distancia de un mordisco, nunca tiene lugar para bajar
  }
  const [x, y] = lead(f, p, q, t); f.up = Math.max(tz, d > 1.6 ? K.high * Math.min(1, d / 3) : 0.2); go(f, x, y, true);
  if (d > (big ? f.a + 0.14 : touch(f, t) + 0.05)) { if (d < 0.8 && facing(f, p, q) < 0) { f.mode = 'off'; f.next = tick + 14; } return; }
  if (Math.abs(c.z - tz) > 0.55) { if (facing(f, p, q) < 0.2) { f.mode = 'off'; f.next = tick + 14; } return; }
  f.tired = Math.min(1, f.tired + K.puff); f.next = rest(ctx, f); f.mode = 'off'; f.bit = tick;
  T.meet(ctx, t, f); if (f.dead) return;                                    // el que tiene espolones lo recibe con las patas para arriba
  if (rng() > 0.86 - (kinOf(t)?.nimble ?? 0) * (kinOf(f)?.nimble ? 0.4 : 1) - f.tired * 0.15) return;
  const stoop = c.z >= tz - 0.1 ? 1.7 : 1;                                  // con el envión de la caída
  if (clings(f) && t.max < f.max * 5 && rng() < 0.6) f.grip = { until: tick + 14 + Math.floor(rng() * 24) };
  T.strike(ctx, f, t, force(ctx, f, t, T) * stoop, 0.05); if (t.how === 'fly') burst(q.x, q.y - tz, 'feather', rng);
}

// En tierra: al tiburón y al pulpo les falta el agua para respirar; a la orca y a la ballena las aplasta su propio peso y se recalientan.
export function gasps(ctx, f, T) {
  if (f.how !== 'stuck' && f.kind !== 'octopus') return false;
  const v = f.max / (GASP[f.kind] ?? KIN[f.kind].dry);
  ctx.A.hitAt = ctx.tick; return T.hurt(ctx, f, v, f.by);
}

// ---- moverse ---- Va hacia donde apunta y dobla de a poco. sx, sy: el empujón de los que tiene encima.
export function freeMove(ctx, f, p, sx, sy) {
  const { grid, tick } = ctx, c = f.c, K = f.K, wl = Math.hypot(f.wx, f.wy), want = wl > 0.03, out = tick < f.stun, sat = f.how === 'fly' && f.mode === 'perch' && !f.flee || f.flee && f.hide;
  const dash = f.dash; f.dash = false; if (f.flee) { f.grip = null; f.mode = 'off'; f.up = f.hide ? 0 : K.high; }
  let a = headOf(f), to = want ? Math.atan2(f.wy, f.wx) : a + f.turn * 0.02;
  if (!inBounds(grid, p.x + Math.cos(a) * 2, p.y + Math.sin(a) * 2) && !f.held) to = Math.atan2(grid.h / 2 - p.y, grid.w / 2 - p.x);
  let da = to - a; da -= Math.round(da / (2 * PI)) * 2 * PI; if (!out) a += Math.max(-K.turn, Math.min(K.turn, da));
  c.hx = Math.cos(a); c.hy = Math.sin(a); if (Math.abs(c.hx) > 0.15) c.face = c.hx > 0 ? 1 : -1;
  const hard = Math.abs(da) > 1.2 ? 0.55 : 1, slow = (1 - f.tired * 0.3) * (tick < f.limp ? 0.7 : 1);
  let v = out || (sat && !want) ? 0 : f.run * slow * hard * (dash ? 1 : want ? 0.6 : f.how === 'fly' ? 0.5 : 0.22);
  if (f.how === 'fly' && c.z < 0.1 && (f.up ?? 0) < 0.1) v = 0;             // posado
  if (f.held) v = Math.min(v, (f.hold ?? wl) * 0.5); f.held = false; f.hold = null;
  f.sp = (f.sp ?? 0) + (v - (f.sp ?? 0)) * 0.25; f.vx = c.hx * f.sp; f.vy = c.hy * f.sp;
  const k = f.how === 'swim' ? 0.22 : 0.1;
  p.x = Math.max(EDGE, Math.min(grid.w - EDGE, p.x + f.vx + f.kx + sx * k)); p.y = Math.max(EDGE, Math.min(grid.h - EDGE, p.y + f.vy + f.ky + sy * k)); f.kx *= 0.7; f.ky *= 0.7;
  if (f.how === 'fly') { const up = ctx.A.over ? f.K.high * 0.8 : f.up ?? K.high; c.z += Math.max(-0.12, Math.min(0.05 * (1 - f.tired * 0.4), up - c.z)); if (c.z < 0.01) c.z = 0; }
  f.tired = Math.max(0, Math.min(1, f.tired + (dash ? 0.0009 : c.z > 0.1 ? -0.0003 : f.hide || sat ? -0.004 : -0.0012)));
  dress(ctx, f, out, want);
}
// Con qué dibujo se lo ve.
function dress(ctx, f, out, want) {
  const { grid, tick } = ctx, c = f.c, near = f.mode === 'in' && !!f.foe && !f.flee, hot = near || tick - (f.bit ?? -99) < 8 || !!f.grip; c.spo = null;
  c.belly = out;
  if (f.how === 'swim') {
    if (f.kind === 'orca' || f.kind === 'whale') {
      const slap = tick < (f.slap ?? 0); c.s = slap ? 'slap' : f.kind === 'orca' && hot ? 'hunt' : 'swim'; c.dp = (c.dp ?? 0.2) + ((slap || (tick + f.luck) % 420 < 60 ? 0 : hot ? 0.1 : 0.24) - (c.dp ?? 0.2)) * 0.08;
      if ((tick + f.luck) % 420 === 30) c.spout = tick;                     // sube a respirar
    } else if (f.kind === 'octopus') { c.s = f.grip ? 'land' : 'swim'; }
    else if (f.kind === 'caiman') { c.s = hot ? 'lunge' : 'swim'; if (hot) c.spo = { st: 'me', hit: tick - (f.bit ?? -99) < 5 }; }
    else if (f.kind === 'seaotter') c.s = hot || want ? 'dive' : 'swim';
    else if (c.k === 'pfish') c.s = f.flee ? 'flee' : hot ? 'chase' : 'swim';
    else if (f.kind === 'duck' || f.kind === 'frog') { c.s = f.kind === 'duck' ? 'swim' : 'walk'; if (tick - (f.bit ?? -99) < 5) c.spo = { st: 'me', hit: true }; }
    else c.s = f.flee ? 'flee' : hot ? 'hunt' : 'swim';
    return;
  }
  const low = c.z < 0.1, dive = near && c.z > 0.5, wet = low && !grid.passable(Math.floor(c.x), Math.floor(c.y)); c.swim = wet ? 1 : 0;
  const S = SHOW[f.kind] ?? kinOf(f).s; c.s = low ? S[0] : dive || f.grip ? S[1] : f.sp > f.run * 0.5 && c.z < (f.up ?? 0) - 0.15 ? S[2] : S[3];
}
const SHOW = { eagle: ['nest', 'dive', 'climb', 'soar'], owl: ['perch', 'swoop', 'fly', 'fly'], vulture: ['wait', 'climb', 'climb', 'soar'], heron: ['walk', 'fly', 'fly', 'fly'], parrot: ['walk', 'fly', 'fly', 'fly'], fairy: ['hover', 'fly', 'fly', 'fly'], toucan: ['walk', 'fly', 'fly', 'fly'] };
// Dos que se cruzan, ¿se estorban? El que pasa por arriba no, y el que ataca o agarra tampoco.
export const apart = (f, o) => f.grip || o.grip || (f.foe === o && f.mode === 'in' && free(f)) || (o.foe === f && o.mode === 'in' && free(o)) || Math.abs((f.how === 'fly' ? f.c.z : 0) - (o.how === 'fly' ? o.c.z : 0)) > 0.5;
export const startHead = (f, dir) => { const a = (dir > 0 ? 0 : PI) + (hash(f.luck, 8, 2) - 0.5) * 0.2; f.c.hx = Math.cos(a); f.c.hy = Math.sin(a); if (f.how === 'fly') f.c.z = f.K.high * (0.7 + hash(f.luck, 4, 4) * 0.3); };
