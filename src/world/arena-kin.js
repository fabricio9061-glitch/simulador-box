// El simulador de peleas: los que no pelean como los demás. Una ficha por especie o raza, y nada más: ES ACÁ DONDE SE SUMA UNA NUEVA.
//
// Una especie nueva entra sola a la lista si tiene su herramienta en Vida (ui/tools.js) y una de estas dos cosas: su golpe en DEFENSE (ai/fight.js), o su ficha acá.
//   life  la vida (una persona: 100) · hit  lo que saca su golpe a una persona · a  medio largo, en casillas · run  casillas por paso · every  cada cuánto pega
//   k     con qué cuerpo se dibuja, si no es el mismo nombre · bug  es un insecto (vive en grid.bugs) · make(k)  lo que lleva puesto; k: el número de cada uno en su bando
//   fly   { a, run, turn, every, high, puff } pelea volando · swim { a, run, turn, every } pelea nadando (arena-free.js) · sea  solo vale algo en el agua · dry  los pasos que aguanta afuera
//   ashore  si es del agua, cuánto pega en tierra
//   s     cómo se lo ve: [andando, peleando] y, si vuela, [posado, en picada, subiendo, dando vueltas]
//   nimble cuánto le erran · clings  se prende y no suelta · pack  van varios contra el mismo · many  se suman de a diez · hop  avanza a los saltos
//   act(ctx, f, foes, p, T)  lo suyo, antes que lo de todos: true si ya se ocupó de este paso
//   on(ctx, f, t, dmg, T)    le acaba de pegar a t (que sigue vivo) · guard(ctx, f, by, dmg, far)  le están pegando: devuelve cuánto le entra
// T son las herramientas de arena.js (KIT). Cómo pelea cada uno sale de cómo es de verdad:
// · Abeja: pica una sola vez a un animal de piel gruesa y se muere, porque el aguijón queda clavado; el olor llama a las demás. Una persona aguanta cerca de mil (discoverwildlife.com).
// · Hormiga: las chicas agarran de las patas y sujetan entre varias; ganan por cantidad (scientificamerican.com/article/ants-and-the-art-of-war). A uno grande se le suben.
// · Bicho torito: mete el cuerno abajo del otro, lo levanta y lo tira (nationalgeographic.com, rhino beetle weapons). · Grillo: se traban con las mandíbulas y el que gana canta.
// · Tortuga de tierra: choca con el caparazón y busca meterse abajo para dar vuelta al otro (enviroliteracy.org). · Libélula: caza en el aire y sujeta con las patas.
import { burst, floatText } from '../core/fx.js';
import { rise } from './powers.js?v=782';
import { RANGE } from './bow.js?v=782';
import { thud } from '../ai/coloso.js?v=782';
import { scorch } from '../ai/atomo.js?v=782';
import { RACES } from '../data/races.js?v=782';
import { hang, throwIt } from '../ai/amasijo.js?v=782';

const roll = (ctx, p) => ctx.rng() < p;
const later = (o, t) => { if (!o.dead) o.next = Math.max(o.next, t); };
// Tirarlo por el aire de verdad: vuela y cae (powers.js). El que nada o vuela no se levanta.
export function toss(ctx, f, o, up, way, T) {
  if (o.dead || o.how === 'swim' || o.how === 'fly' || o.how === 'stuck') return false;
  const p = T.at(ctx.w, f), q = T.at(ctx.w, o), d = Math.hypot(q.x - p.x, q.y - p.y) || 1, b = o.bug;
  o.land = -1; o.spot = null; o.shot = false; o.ride = null; o.stun = ctx.tick + 24;
  rise(ctx.w, ctx.grid, b ? { b: o.c } : o.c ? { c: o.c } : { e: o.e }, { by: null, vz: up, vx: (q.x - p.x) / d * way, vy: (q.y - p.y) / d * way * 0.6 }); return true;
}
const flat = (T, ctx, a, b) => T.gap(T.at(ctx.w, a), T.at(ctx.w, b));
const nearest = (ctx, f, p, reach) => ctx.crowd.best(p, f.side, 0, (o, d) => d, reach);

// ---- subírsele encima ---- Hormigas y termitas: a uno mucho más grande le trepan y lo muerden desde ahí, repartidas por el cuerpo.
function climb(ctx, f, foes, p, T) {
  const { tick, w } = ctx, c = f.c;
  if (!f.foe || f.foe.dead || tick >= f.think) { const was = f.foe; T.choose(ctx, f, p, foes, new Map()); if (f.foe !== was) f.ride = null; }
  const t = f.foe; if (!t || t.a < f.a * 2.2 || t.how === 'fly' || t.how === 'swim') { f.ride = null; c.z = 0; return false; }   // de su tamaño: pelea en el suelo, como todos
  const q = T.at(w, t), u = (f.luck % 97) / 97, v = (f.luck % 53) / 53; T.pose(ctx, f, null, !!f.ride);
  if (!f.ride) {
    f.wx = q.x - p.x; f.wy = q.y - p.y; if (Math.abs(f.wx) > t.a + 0.05 || Math.abs(f.wy) > t.b + 0.12) return true;
    f.ride = t; f.up = 0; f.next = Math.max(f.next, tick + 6);
  }
  f.up = Math.min(1, f.up + 0.03);                                          // sube de a poco
  const tall = t.arm ? 0.95 : Math.min(1, t.a * 1.1), wide = t.arm ? 0.13 : t.a * 0.7, walk = Math.sin(tick * 0.05 + f.luck) * 0.05;
  f.wx = f.wy = 0; p.x = q.x + (u - 0.5) * 2 * wide + walk; p.y = q.y + 0.03; c.z = f.up * (0.08 + v * tall); c.face = Math.cos(tick * 0.05 + f.luck) > 0 ? 1 : -1;
  if (tick < f.next) return true;
  f.next = tick + Math.round(f.pace * (0.8 + ctx.rng() * 0.5)); c.hitAt = tick; if (roll(ctx, 0.85)) T.strike(ctx, f, t, f.hit * T.hide(f, t) * (0.65 + 0.7 * ctx.rng()), 0);
  return true;
}
// ---- a los saltos ----
function hop(ctx, f, far, high) {                                           // c.z sigue el salto mientras avanza
  const c = f.c, go = Math.hypot(f.vx, f.vy) > 0.006; f.ph = go || f.ph > 0 ? (f.ph ?? 0) + 1 / far : 0; if (f.ph >= 1) f.ph = go ? 0 : 0;
  c.p = f.ph; c.z = Math.sin(f.ph * Math.PI) * high; return f.ph > 0;
}
// ---- el topo, por abajo ---- Va bajo tierra, donde nadie le pega, y sale al lado del otro.
function burrow(ctx, f, foes, p, T) {
  if (ctx.A.sea) return false;
  const { tick } = ctx, c = f.c; if (!f.foe || f.foe.dead || tick >= f.think) T.choose(ctx, f, p, foes, new Map());
  const t = f.foe; if (!t) { c.deep = undefined; return false; }
  const q = T.at(ctx.w, t), d = T.gap(p, q);
  if (tick < (f.outTo ?? 0)) { c.deep = undefined; f.under = false; return false; }   // salió: pelea arriba un rato, como todos
  if (f.under && d < t.a + f.a + 0.3) { c.deep = undefined; f.under = false; f.outTo = tick + 45; f.next = tick + 2; burst(p.x, p.y + 0.35, 'dust', ctx.rng); return false; }
  c.deep = 1; c.s = 'walk'; f.under = true; f.spot = null; f.land = -1; const L = t.a * 0.85 + f.reach; f.wx = q.x + (p.x < q.x ? -L : L) - p.x; f.wy = q.y - p.y; return true;
}
// ---- la rana ---- A lo que le entra en la boca le tira la lengua y se lo traga. A los demás, saltos y empujones.
function tongue(ctx, f, foes, p, T) {
  const { tick, w } = ctx; if (tick < (f.lickAt ?? 0)) return false;
  for (const o of ctx.crowd.within(p, 1, f.side)) {
    if (o.dead || !o.bug || o.max > 1.3) continue; const q = T.at(w, o), d = T.gap(p, q); if (d > 0.95) continue;
    f.lickAt = tick + 26 + Math.floor(ctx.rng() * 16); f.c.face = q.x >= p.x ? 1 : -1; f.c.lick = { x: o.c.x, y: o.c.y - (o.c.z ?? 0), until: tick + 4 };
    if (roll(ctx, o.max > 0.8 ? 0.45 : 0.75)) T.strike(ctx, f, o, 9, 0); return true;
  }
  return false;
}
// ---- el elfo ---- Tira y se corre: nunca deja que se le arrimen mientras le queden flechas y tenga para dónde ir.
function kite(ctx, f, foes, p, T) {
  if (f.shot || !(ctx.w.get(f.e, 'Bow')?.arrows > 0) || f.tired > 0.8) return false;
  const [t, d] = nearest(ctx, f, p, 6); if (!t || d > (f.away ? 3.6 : 2.3) + t.a) { f.away = false; return false; }
  const by = ctx.crowd.within(p, d + 6, f.side); let best = null, bs = 0.3;
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, x = Math.cos(a), y = Math.sin(a); if (!T.can(ctx, f, p.x + x * 1.2, p.y + y * 1.2) || !T.can(ctx, f, p.x + x * 2.6, p.y + y * 2.6)) continue; let m = Infinity; for (const o of by) if (!o.dead) m = Math.min(m, T.gap({ x: p.x + x * 1.5, y: p.y + y * 1.5 }, T.at(ctx.w, o))); if (m - d > bs) { bs = m - d; best = [x, y]; } }
  if (!best) { f.away = false; return false; }                             // acorralado: a pelear
  f.away = true; f.spot = null; f.land = -1; f.wx = best[0]; f.wy = best[1]; f.dash = true; f.foe = t; T.pose(ctx, f, ctx.w.get(f.e, 'Brain').job, false); return true;
}
// ---- el alien ---- No lleva armas: canta parejo y el aire levanta lo que tiene adelante (lo mismo que usan para levantar sus vainas, race-lore.js). A uno liviano
// lo revolea; al pesado no lo mueve, pero el zumbido lo aturde. Cada canto lo cansa, y si se le arriman pelea a mano, flojo.
const HUM = { far: 4.6, rest: 62 };
function hum(ctx, f, foes, p, T) {
  const { w, tick, rng } = ctx, job = w.get(f.e, 'Brain').job;
  if (f.song) {
    const t = f.song.t, q = !t.dead && T.at(w, t); if (!q || t.gone || T.gap(p, q) > HUM.far + 1.5) { f.song = null; job.act = null; return true; }
    T.look(f, p, q); job.act = 'shake'; if (tick % 3 === 0) burst(q.x, q.y + 0.2 - rng() * 0.4, 'spark', rng); if (tick < f.song.at) return true;
    f.song = null; job.act = null; f.next = tick + 8; const lift = Math.min(1, 105 / t.max);
    if (t.max < 230 && toss(ctx, f, t, 0.2 + 0.24 * lift, 0.07 + rng() * 0.06, T)) T.strike(ctx, f, t, 15 * (0.7 + 0.6 * rng()), 0, true);
    else { T.strike(ctx, f, t, 7 * (0.7 + 0.6 * rng()), 0.02, true); if (!t.dead) { later(t, tick + 26); t.limp = tick + 40; } }
    return true;
  }
  if (tick < (f.humAt ??= tick + 10 + f.luck % 40)) return false;
  const [near, d] = nearest(ctx, f, p, HUM.far); if (!near || d > HUM.far) return false;
  const t = near; if (t.stun > tick) return false;                         // a ese ya lo revoleó otro
  f.song = { t, at: tick + 12 }; f.spot = null; f.land = -1; f.humAt = tick + HUM.rest + Math.floor(rng() * 30); f.tired = Math.min(1, f.tired + 0.05); return true;
}

// ---- el alien del rayo ---- La misma luz con que dan forma y cosechan (render/rig-human.js: beamOut), pero junta y derecha. Quema de a poco mientras lo sigue; después descansa.
const RAY = { far: 5.4, long: 22, rest: 34 };
function ray(ctx, f, foes, p, T) {
  const { w, grid, tick, rng } = ctx, job = w.get(f.e, 'Brain').job, Y = f.ray;
  if (Y) {
    const t = Y.t, q = !t.dead && !t.under && T.at(w, t);
    if (!q || tick > Y.at + RAY.long || T.gap(p, q) > RAY.far + 1) { f.ray = null; job.act = null; f.rayAt = tick + RAY.rest + Math.floor(rng() * 12); return false; }
    T.look(f, p, q); p.dir = 'side'; job.act = 'beam'; f.wx = f.wy = 0; const up = (t.c?.z ?? 0) + Math.min(1.2, t.b * 1.4);
    if (tick > Y.at + 3) { grid.rays.push({ x0: p.x + p.face * 0.42, y0: p.y - 0.18, x1: q.x + Math.sin(tick * 0.7) * 0.06, y1: q.y - up + 0.12, color: w.get(f.e, 'Genes')?.lamp ?? '#7ff0e0' }); if ((tick - Y.at) % 4 === 0) { burst(q.x, q.y - up + 0.1, 'spark', rng); T.strike(ctx, f, t, 11 * (0.8 + 0.4 * rng()) * Math.max(0.35, T.hide(f, t)), 0, true); } }
    return true;
  }
  if (tick < (f.rayAt ??= tick + f.luck % 16) || f.tired > 0.9) return false;
  const [t, d] = nearest(ctx, f, p, RAY.far); if (!t || d > RAY.far) return false;
  f.ray = { t, at: tick }; f.spot = null; f.land = -1; f.tired = Math.min(1, f.tired + 0.035); return true;
}
// ---- los mutantes ---- El coloso junta los dos puños y golpea el piso: a los de alrededor los levanta por el aire.
const SLAM = { r: 3, every: 95 };
function pound(ctx, f, foes, p, T) {
  const { w, tick, rng, grid } = ctx, job = w.get(f.e, 'Brain').job;
  if (f.slam) {
    f.wx = f.wy = 0; job.act = null; if (tick < f.slam) return true;
    const x = p.x + p.face * 1.2; thud(grid, x, p.y, 3.2); floatText(p.x, p.y - 3, '¡BUM!', '#ffd98a'); for (let k = 0; k < 5; k++) burst(x - 1.4 + rng() * 2.8, p.y - 0.3 + rng() * 0.9, 'dust', rng);
    for (const o of ctx.crowd.within({ x, y: p.y }, SLAM.r + 2, f.side)) { const q = T.at(w, o), d = T.gap({ x, y: p.y }, q) - o.a * 0.8; if (o.dead || d > SLAM.r || (o.c?.z ?? 0) > 1) continue; T.strike(ctx, f, o, f.hit * 0.45 * (1 - d / SLAM.r * 0.6) * T.hide(f, o), 0.4); if (!o.dead && o.max < 400) toss(ctx, f, o, 0.16 + 0.16 * (1 - d / SLAM.r), 0.09, T); }
    f.slam = 0; job.smash = false; job.next = 1e12; f.next = tick + 14; f.slamAt = tick + SLAM.every + Math.floor(rng() * 40); return true;
  }
  if (tick < (f.slamAt ??= tick + 30) || f.land >= 0) return false;
  let n = 0; for (const o of ctx.crowd.within(p, SLAM.r + 1, f.side)) if (!o.dead && T.gap(p, T.at(w, o)) - o.a < SLAM.r) n += o.max > 300 ? 3 : 1;
  if (n < 3) return false;
  f.slam = tick + 11; f.spot = null; job.smash = true; job.next = f.slam - 3; job.hitAt = f.slam; return true;
}
// El atomosaurio: junta el aliento en las esquirlas y barre una línea. Quema a todo el que esté en el camino, también a los suyos: por eso busca por dónde pasan menos.
const ATOM = { near: 4.2, far: 12, charge: 32, blow: 30, out: 12, rest: 150, mouth: 2.3, high: 3.1 };
const offLine = (q, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, u = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.y - a.y) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(q.x - a.x - dx * u, q.y - a.y - dy * u); };
function breath(ctx, f, foes, p, T) {
  const { w, grid, tick, rng, A } = ctx, job = w.get(f.e, 'Brain').job, Q = f.breath;
  if (Q) {
    f.wx = f.wy = 0; const u = tick - Q.at; p.face = Q.x > p.x ? 1 : -1; job.glow = Math.min(1, u / ATOM.charge);
    if (u < ATOM.charge) { if (Q.t && !Q.t.dead) { const q = T.at(w, Q.t); if ((q.x - p.x) * p.face > ATOM.near - 0.6) { Q.x = q.x; Q.y = q.y; } } job.act = 'charge'; job.beam = null; return true; }
    const v = u - ATOM.charge;
    if (v < ATOM.blow) {
      const mouth = { x: p.x + p.face * ATOM.mouth, y: p.y }, to = { x: Q.x + p.face * 0.6, y: Q.y - 0.1 + Math.sin(v / ATOM.blow * Math.PI * 2) * 0.9 };   // barre de arriba para abajo
      job.act = 'blow'; job.beam = { ...to, t: v, n: ATOM.blow }; job.pitch = Math.max(-0.5, Math.min(0.85, Math.atan2(to.y - 0.5 - (p.y - ATOM.high), Math.max(0.6, Math.abs(to.x - p.x) - ATOM.mouth))));
      if (v === 0) { floatText(p.x + p.face * 3, p.y - 3, '¡FSSHHHRAAA!', '#ffb0ec'); thud(grid, p.x, p.y, 2.4); }
      if (v > 4 && v % 5 === 0) for (const o of A.list) { if (o === f || o.dead || o.under || (o.c?.z ?? 0) > 1.4 || offLine(T.at(w, o), mouth, to) > 0.55 + o.b) continue; const q = T.at(w, o); burst(q.x, q.y - 0.2, 'atom', rng); if (T.hurt(ctx, o, Math.max(o.max * 0.05, 30), f)) continue; if (!o.c) w.get(o.e, 'Brain').reel = tick; o.land = -1; }
      if (v > 4 && v % 3 === 0) { burst(to.x + (rng() - 0.5) * 0.8, to.y - rng() * 0.8, 'atom', rng); burst(to.x, to.y, 'smoke', rng); }
      if (v === 12 && !A.sea) scorch(ctx, to.x, to.y, 1.1); if (v === 20) thud(grid, to.x, to.y, 3); A.hitAt = tick; return true;
    }
    job.beam = null; job.act = 'charge'; job.glow = Math.max(0, 1 - (v - ATOM.blow) / ATOM.out); if (v < ATOM.blow + ATOM.out) return true;
    job.act = null; job.glow = 0; f.breath = null; f.breathAt = tick + ATOM.rest + Math.floor(rng() * 60); return false;
  }
  if (tick < (f.breathAt ??= tick + 20) || f.land >= 0 || tick % 5) return false;
  let best = null, bs = 0; const all = ctx.crowd.within(p, ATOM.far, f.side).filter(o => !o.dead && !o.bug), step = Math.max(1, Math.floor(all.length / 14));
  for (let i = 0; i < all.length; i += step) {                              // a cuál conviene apuntarle: el que tenga más rivales en la línea
    const o = all[i], q = T.at(w, o), dx = Math.abs(q.x - p.x); if (dx < ATOM.near || dx > ATOM.far || Math.abs(q.y - p.y) > dx * 0.75) continue;
    const m = { x: p.x + Math.sign(q.x - p.x) * ATOM.mouth, y: p.y }; let s = 0; for (const z of all) if (offLine(T.at(w, z), m, q) < 0.8) s += z.max > 300 ? 4 : 1; for (const z of A.list) if (z.side === f.side && z !== f && !z.dead && offLine(T.at(w, z), m, q) < 0.8) s -= 2; if (s > bs) { bs = s; best = o; }
  }
  if (!best) return false; const q = T.at(w, best); f.breath = { t: best, x: q.x, y: q.y, at: tick }; f.spot = null; return true;
}

// Sobek: con dos o más al costado o atrás, los barre de un coletazo. Al que muerde y no pesa mucho lo agarra y gira con él en la boca, que lo termina.
const LASH = { r: 4.2, every: 60, roll: 34 };
function lash(ctx, f, foes, p, T) {
  const { w, tick, rng, grid, A } = ctx, job = w.get(f.e, 'Brain').job, dust = A.sea ? 'splash' : 'dust';
  if (f.grip) {
    const t = f.grip.t, u = tick - f.grip.at, q = !t.dead && T.at(w, t); f.wx = f.wy = 0; job.act = 'roll'; job.roll = u; if (u % 6 === 0) { burst(p.x + (rng() - 0.5) * 4, p.y + 0.2, dust, rng); thud(grid, p.x, p.y, 1); }
    if (q) { if (t.max < 420) { q.x = p.x + p.face * 2.9; q.y = p.y + 0.05; } if (!t.dead && u % 9 === 8) { T.strike(ctx, f, t, f.hit * (t.max < 420 ? 0.5 : 0.7) * T.hide(f, t), 0); if (!t.dead) t.stun = Math.max(t.stun, tick + 10); } }
    if (u < LASH.roll && q && !t.dead) return true; f.grip = null; job.act = null; job.roll = null; f.next = tick + 14; f.gripAt = tick + 50; return true;
  }
  if (f.lash) {
    f.wx = f.wy = 0; job.act = 'tail'; job.next = f.lash; if (tick < f.lash) return true;
    if (tick === f.lash) {
      const X = -p.face; job.hitAt = tick; thud(grid, p.x + X * 2.4, p.y, 2.6); for (let k = 0; k < 6; k++) burst(p.x + X * (0.6 + rng() * 3.6), p.y - 0.4 + rng() * 0.9, dust, rng);
      for (const o of ctx.crowd.within(p, LASH.r + 2, f.side)) { const q = T.at(w, o), dx = (q.x - p.x) * X; if (o.dead || dx < -1.2 || dx > LASH.r + o.a || Math.abs(q.y - p.y) > 1.9 || (o.c?.z ?? 0) > 1) continue; T.strike(ctx, f, o, f.hit * 0.5 * T.hide(f, o), 0.4); if (!o.dead && o.max < 400) toss(ctx, f, o, 0.24, 0.14, T); }
    }
    if (tick < f.lash + 9) return true; f.lash = 0; job.act = null; job.next = 1e12; f.next = tick + 6; f.lashAt = tick + LASH.every + Math.floor(rng() * 30); return true;
  }
  if (tick < (f.lashAt ??= tick + 25) || f.land >= 0) return false;
  let n = 0; for (const o of ctx.crowd.within(p, LASH.r + 1, f.side)) { const q = T.at(w, o); if (!o.dead && (q.x - p.x) * -p.face > -0.8 && Math.abs(q.y - p.y) < 1.8) n += o.max > 300 ? 2 : 1; }
  if (n < 2) return false; f.lash = tick + 10; f.spot = null; job.act = 'tail'; return true;
}

// El Kraken: sale a flor de agua y estira los brazos. Aprieta a uno, lo trae, y con los que le sobran les pega a otros dos. En tierra se arrastra, pero los brazos llegan igual.
const ARMS8 = { far: 3.4, every: 24 };
function arms(ctx, f, foes, p, T) {
  const { w, tick, rng, A } = ctx, c = f.c, M = c.kr; if (!M) return false;
  if (f.held8 && !f.held8.dead && M.act) f.foe = f.held8; else if (!f.foe || f.foe.dead || tick >= f.think) T.choose(ctx, f, p, foes, new Map());   // al que tiene agarrado no lo suelta porque otro le pegue
  const t = f.foe, q = t && T.at(w, t), d = q ? T.gap(p, q) - t.a * 0.7 : 1e9; f.spot = null; f.land = -1; if (T.free(f)) f.mode = 'idle';
  if (!t) { M.act = f.held8 = null; c.s = 'swim'; return true; }
  if (d > ARMS8.far + (M.act ? 0.8 : 0) || (t.c?.z ?? 0) > 2.4) { M.act = f.held8 = null; c.s = A.sea ? 'swim' : 'haul'; c.dp = Math.min(0.3, (c.dp ?? 0.3) + 0.01); f.wx = q.x - p.x; f.wy = q.y - p.y; f.dash = d < 8; return true; }
  if (!M.act || M.act.id !== t.e) { M.act = { k: 'grab', id: t.e, hold: tick, next: tick + 12, t: 0 }; f.held8 = t; if (rng() < 0.15) floatText(p.x, p.y - 3, '¡BLUUUOOORG!'); }
  const G = M.act; G.x = q.x; G.y = q.y; c.s = 'grab'; c.dp = Math.max(0.06, (c.dp ?? 0.3) - 0.03); c.face = q.x > p.x ? 1 : -1; f.wx = f.wy = 0;
  if (t.max < f.max * 0.6 && d > 1.4 && tick > G.hold + 8) { t.kx += (p.x - q.x) / d * 0.012; t.ky += (p.y - q.y) / d * 0.012; }   // lo trae
  if (tick < G.next) return true;
  G.next = tick + Math.round(ARMS8.every * (0.85 + rng() * 0.3) * (1 + f.tired * 0.5)); c.hitAt = tick; f.tired = Math.min(1, f.tired + 0.01); f.busy = tick; burst(q.x, q.y + 0.3, A.sea ? 'splash' : 'dust', rng); T.strike(ctx, f, t, f.hit * (0.7 + 0.6 * rng()) * T.hide(f, t), 0.05); if (!t.dead) { later(t, tick + 9); if (t.c && T.free(t)) t.stun = Math.max(t.stun, tick + 5); }
  let n = 0; for (const o of ctx.crowd.within(p, ARMS8.far + 1, f.side)) { if (n > 1) break; if (o === t || o.dead || (o.c?.z ?? 0) > 1.4 || T.gap(p, T.at(w, o)) - o.a > ARMS8.far) continue; n++; T.strike(ctx, f, o, f.hit * 0.55 * T.hide(f, o), 0.3); if (!o.dead && o.max < 400 && !A.sea) toss(ctx, f, o, 0.2, 0.12, T); }
  return true;
}

// Aracne: desde lejos les tira seda. El que queda pegado no puede moverse ni pegar por un rato, y ella va y lo muerde. A los enormes la seda no los para. El veneno los va aflojando.
const SILK = { near: 2, far: 7, every: 42, stick: 46 };
function weave(ctx, f, foes, p, T) {
  const { w, tick, rng, grid } = ctx, job = w.get(f.e, 'Brain').job, Q = f.silk; if (grid.silkShots?.length) grid.silkShots = grid.silkShots.filter(s => tick < s.at + s.n);
  if (Q) {
    f.wx = f.wy = 0; job.act = 'spit'; job.next = Q.at + 7; const q = !Q.t.dead && T.at(w, Q.t); if (q) p.face = q.x > p.x ? 1 : -1;
    if (tick === Q.at + 7 && q) { Q.x = q.x; Q.y = q.y; (grid.silkShots ??= []).push({ x0: p.x + p.face * 0.9, y0: p.y - 0.3, x1: q.x, y1: q.y, at: tick, n: 9, by: f.e }); }
    if (tick === Q.at + 16 && Q.x != null) for (const o of ctx.crowd.within({ x: Q.x, y: Q.y }, 1.6, f.side)) {   // se abre como una red: agarra a los que estén juntos
      const z = T.at(w, o); if (o.dead || o.max > 420 || (o.c?.z ?? 0) > 1.2 || Math.hypot(z.x - Q.x, z.y - Q.y) > 1.15) continue; o.stun = Math.max(o.stun, tick + SILK.stick); o.limp = tick + SILK.stick * 2; burst(z.x, z.y, 'dust', rng); const S = { q: null, str: 1, wrap: 0, by: f.e, at: tick, until: tick + SILK.stick }; if (o.c) o.c.silk = S; else w.get(o.e, 'Brain').silk = S; (f.nets ??= []).push(o);
    }
    if (tick < Q.at + 18) return true; f.silk = null; job.act = null; job.next = 1e12; f.silkAt = tick + SILK.every + Math.floor(rng() * 20); f.next = tick + 4; return true;
  }
  if (f.nets?.length && tick % 10 === 0) f.nets = f.nets.filter(o => { const h = o.c ?? w.get(o.e, 'Brain'); if (h?.silk && h.silk.until > tick && !o.dead) return true; if (h) h.silk = undefined; return false; });
  if (tick < (f.silkAt ??= tick + 12) || f.land >= 0 || f.tired > 0.92) return false;
  let best = null, bs = 0; for (const o of ctx.crowd.within(p, SILK.far, f.side)) { if (o.dead || o.max > 420 || o.stun > tick || (o.c?.z ?? 0) > 1.2) continue; const q = T.at(w, o), d = T.gap(p, q); if (d < SILK.near) continue; let s = 2 - d * 0.1; for (const z of ctx.crowd.within(q, 1.4, f.side)) if (!z.dead) s++; if (s > bs) { bs = s; best = o; } }
  if (!best) return false; f.silk = { t: best, at: tick }; f.spot = null; f.tired = Math.min(1, f.tired + 0.02); return true;
}

// El Lobizón: al que está a unos pasos le salta encima y lo voltea; de los que tenga alrededor cae sobre el que esté más metido entre los suyos.
// El Socavón: se mete en la tierra, va por abajo adonde hay más juntos y sale de golpe: vuelan. Abajo no se le puede pegar. Con varios encima, golpea el suelo.
const DIG = { near: 2.4, far: 13, every: 80, slam: 2.7 };
function delve(ctx, f, foes, p, T) {
  const { w, tick, rng, grid } = ctx, b = w.get(f.e, 'Brain'), job = b.job, D = f.dig, S = f.slam;
  const out = (r, v, up) => { for (const o of ctx.crowd.within(p, r + 1, f.side)) { const q = T.at(w, o), d = T.gap(p, q); if (o.dead || d - o.a * 0.7 > r || (o.c?.z ?? 0) > 0.8) continue; T.strike(ctx, f, o, v * T.hide(f, o), 0.4); if (!o.dead && o.max < 420) toss(ctx, f, o, up, 0.07, T); } };
  if (D) {
    f.wx = f.wy = 0; const u = tick - D.at; if (u < 16) { job.act = 'dig'; job.sink = Math.max(0, (u - 5) / 11); if (u % 3 === 0) burst(p.x + rng() - 0.5, p.y + 0.2, 'soil', rng); return true; }
    if (!D.up) {
      b.inDen = true; f.under = true; job.phase = 'go'; job.sink = 1; if (!D.t.dead) { const q = T.at(w, D.t); D.x = q.x; D.y = q.y; } const dx = D.x - p.x, dy = D.y - p.y, d = Math.hypot(dx, dy), v = 0.12; if (u % 4 === 0) (grid.furrows ??= []).push({ x: p.x, y: p.y, r: 0.5, at: tick, s: (p.x * 73 | 0) & 63 });
      if (d > v && u < 180) { p.x += dx / d * v; p.y += dy / d * v; return true; }
      D.up = tick; b.inDen = false; f.under = false; job.phase = null; job.act = 'rise'; job.hitAt = tick; thud(grid, p.x, p.y, 3); (grid.furrows ??= []).push({ x: p.x, y: p.y, r: 1.1, at: tick, k: 'hole', s: tick & 63 }); for (let k = 0; k < 6; k++) burst(p.x + (rng() - 0.5) * 1.8, p.y, 'soil', rng); out(1.5, f.hit * 1.1, 0.26);
    }
    job.sink = Math.max(0, 1 - (tick - D.up) / 7); if (tick - D.up < 12) return true; f.dig = null; job.act = null; job.sink = 0; f.next = tick + 8; f.digAt = tick + DIG.every + Math.floor(rng() * 50); return true;
  }
  if (S) { f.wx = f.wy = 0; job.act = 'pound'; job.next = S + 13; if (tick === S + 13) { job.hitAt = tick; thud(grid, p.x, p.y, 4); (grid.furrows ??= []).push({ x: p.x, y: p.y, r: DIG.slam, at: tick, k: 'crack', s: tick & 63 }); out(DIG.slam, f.hit * 0.4, 0.13); } if (tick < S + 25) return true; f.slam = null; job.act = null; job.next = null; f.next = tick + 8; f.slamAt = tick + 95 + Math.floor(rng() * 50); return true; }
  if (f.land >= 0 || f.stun > tick) return false;
  if (tick >= (f.slamAt ??= tick + 30) && ctx.crowd.within(p, DIG.slam, f.side).filter(o => !o.dead && T.gap(p, T.at(w, o)) < DIG.slam).length > 2) { f.slam = tick; f.spot = null; return true; }
  if (tick < (f.digAt ??= tick + 10) || ctx.A?.sea) return false;
  let best = null, bs = 0; for (const o of ctx.crowd.within(p, DIG.far, f.side)) { if (o.dead || (o.c?.z ?? 0) > 0.8) continue; const q = T.at(w, o), d = T.gap(p, q); if (d < DIG.near) continue; let v = 2 - d * 0.05; for (const z of ctx.crowd.within(q, 1.2, f.side)) if (!z.dead) v++; if (v > bs) { bs = v; best = o; } }
  if (!best) return false; const q = T.at(w, best); f.dig = { t: best, at: tick, x: q.x, y: q.y }; p.face = q.x > p.x ? 1 : -1; f.spot = null; f.tired = Math.min(1, f.tired + 0.02); return true;
}

// El Engendro: levanta una piedra enorme y la tira adonde hay más juntos. A los que tiene encima les pega.
const LOB = { near: 3, far: 11, lift: 34, every: 90 };
function lob(ctx, f, foes, p, T) {
  const { w, tick, rng, grid } = ctx, job = w.get(f.e, 'Brain').job, L = f.lob;
  if (L) {
    f.wx = f.wy = 0; job.t = tick - L.at; job.act = tick < L.at + 16 ? 'stoop' : tick < L.go + 12 ? 'hurl' : null; job.letGo = L.go;
    if (tick < L.go - 4 && !L.t.dead) { const q = T.at(w, L.t); L.x = q.x; L.y = q.y; p.face = q.x > p.x ? 1 : -1; }
    if (tick === L.go) { L.x += (rng() - 0.5) * 0.9; L.y += (rng() - 0.5) * 0.7; L.T = Math.max(8, Math.round(Math.hypot(L.x - p.x, L.y - p.y) * 1.8)); (grid.tossed ??= []).push({ x0: p.x + p.face * 1.6, y0: p.y - 3.4, x1: L.x, y1: L.y, at: tick, T: L.T, big: true }); if (grid.tossed.length > 20) grid.tossed.shift(); }
    if (tick < L.go + (L.T ?? 0)) return true;
    thud(grid, L.x, L.y, 2.4); burst(L.x, L.y, 'dust', rng); burst(L.x, L.y, 'soil', rng);
    for (const o of ctx.crowd.within(L, 2.4, f.side)) { const d = T.gap(L, T.at(w, o)) - o.a * 0.8; if (o.dead || d > 1.2 || (o.c?.z ?? 0) > 1) continue; T.strike(ctx, f, o, f.hit * (d < 0.5 ? 0.8 : 0.45) * T.hide(f, o), 0.4); if (!o.dead && o.max < 400) toss(ctx, f, o, 0.2, 0.12, T); }
    f.lob = null; job.act = null; job.letGo = null; f.next = tick + 10; f.lobAt = tick + LOB.every + Math.floor(rng() * 50); return true;
  }
  if (tick < (f.lobAt ??= tick + 20) || f.land >= 0 || f.stun > tick) return false;
  let best = null, bs = 0; for (const o of ctx.crowd.within(p, LOB.far, f.side)) { if (o.dead || (o.c?.z ?? 0) > 0.8) continue; const q = T.at(w, o), d = T.gap(p, q); if (d < 1.8) return false; if (d < LOB.near) continue; let v = 2 - d * 0.05; for (const z of ctx.crowd.within(q, 1.2, f.side)) if (!z.dead) v++; if (v > bs) { bs = v; best = o; } }
  if (!best) return false; const q = T.at(w, best); f.lob = { t: best, at: tick, go: tick + LOB.lift, x: q.x, y: q.y }; f.spot = null; return true;
}
// El Encono: escarba, baja los cuernos y embiste derecho. Cuanto más lastimado, más fuerte pega y más seguido.
const GORE = { near: 3, far: 11, paw: 14, every: 70 };
function gore(ctx, f, foes, p, T) {
  const { w, tick, rng, grid, A } = ctx, b = w.get(f.e, 'Brain'), job = b.job, H = w.get(f.e, 'Health'), F = (b.eth ??= {}).fury = Math.min(1, Math.max(0, 1 - H.hp / H.max) * 1.5), G = f.gore; f.hit0 ??= f.hit; f.hit = f.hit0 * (1 + F * 0.8); if (A.sea) return false;
  if (G) {
    f.wx = f.wy = 0; if (tick < G.go) { job.act = 'paw'; if (tick % 5 === 0) burst(p.x - p.face * 0.6, p.y + 0.2, 'soil', rng); if (!G.t.dead) { const q = T.at(w, G.t); G.x = q.x; G.y = q.y; p.face = q.x > p.x ? 1 : -1; } return true; }
    if (!G.v) { const dx = G.x - p.x, dy = G.y - p.y, d = Math.hypot(dx, dy) || 1, v = 0.19 + F * 0.05; G.v = [dx / d * v, dy / d * v]; G.n = Math.ceil((d + 2) / v); }
    if (G.n-- > 0 && f.stun <= tick) {
      job.act = 'charge'; f.kx = G.v[0]; f.ky = G.v[1]; if (tick % 3 === 0) { burst(p.x, p.y + 0.2, 'dust', rng); thud(grid, p.x, p.y, 1); }
      for (const o of ctx.crowd.within(p, 1.9, f.side)) { if (o.dead || G.hit.includes(o) || (o.c?.z ?? 0) > 1 || T.gap(p, T.at(w, o)) - o.a > 0.95) continue; G.hit.push(o); job.hitAt = tick; T.strike(ctx, f, o, f.hit * T.hide(f, o), 0.4); thud(grid, p.x, p.y, 2); if (o.max > 600) G.n = 0; else if (!o.dead) toss(ctx, f, o, 0.26, 0.15, T); }
      return true;
    }
    f.gore = null; f.kx = f.ky = 0; job.act = null; f.next = tick + 8; f.goreAt = tick + Math.round((GORE.every + rng() * 40) * (1 - 0.6 * F)); return true;
  }
  if (tick < (f.goreAt ??= tick + 6) || f.land >= 0 || f.stun > tick) return false;
  let best = null, bs = 0; for (const o of ctx.crowd.within(p, GORE.far, f.side)) { if (o.dead || (o.c?.z ?? 0) > 0.8) continue; const q = T.at(w, o), d = T.gap(p, q); if (d < GORE.near) continue; let v = 2 - d * 0.05; for (const z of ctx.crowd.within(q, 1.2, f.side)) if (!z.dead) v++; if (v > bs) { bs = v; best = o; } }
  if (!best) return false; const q = T.at(w, best); f.gore = { t: best, go: tick + Math.round(GORE.paw * (1 - 0.4 * F)), x: q.x, y: q.y, hit: [] }; f.spot = null; f.tired = Math.min(1, f.tired + 0.02); return true;
}
// El Raigón: hunde las manos y las raíces salen abajo de los que estén más juntos. Quedan sujetos un rato y los aprietan; él se arrima a los agarrados y los termina.
const ROOT = { near: 2, far: 8, every: 58, stick: 58 };
function snare(ctx, f, foes, p, T) {
  const { w, tick, rng, grid, A } = ctx, job = w.get(f.e, 'Brain').job, Q = f.root; if (A.sea) return false; if (grid.rootRuns?.length) grid.rootRuns = grid.rootRuns.filter(r => tick < r.at + r.n + 26);
  if (f.nets?.length && tick % 10 === 0) f.nets = f.nets.filter(o => { const h = o.c ?? w.get(o.e, 'Brain'); if (h?.silk?.until > tick && !o.dead) { h.silk.tight = Math.min(1, h.silk.tight + 0.12); T.strike(ctx, f, o, 3.5 * T.hide(f, o), 0, true); return true; } if (h) h.silk = undefined; return false; });
  if (Q) {
    f.wx = f.wy = 0; const u = tick - Q.at; job.k = u; job.act = u < 10 ? 'plant' : 'delve'; const q = !Q.t.dead && T.at(w, Q.t); if (q && u < 10) p.face = q.x > p.x ? 1 : -1;
    if (u === 10) { if (!q) { f.root = null; job.act = null; return false; } Q.x = q.x; Q.y = q.y; Q.n = Math.max(4, Math.ceil(T.gap(p, q) / 0.55)); (grid.rootRuns ??= []).push({ x0: p.x + p.face * 0.9, y0: p.y + 0.15, x1: q.x, y1: q.y, at: tick, n: Q.n, by: f.e, s: tick & 63 }); }
    if (u === 10 + Q.n) { thud(grid, Q.x, Q.y, 1.6); for (let k = 0; k < 4; k++) burst(Q.x + (rng() - 0.5) * 1.8, Q.y + (rng() - 0.5) * 0.8, 'soil', rng);
      for (const o of ctx.crowd.within(Q, 2.6, f.side)) { const z = T.at(w, o); if (o.dead || o.max > 420 || (o.c?.z ?? 0) > 0.8 || o.how === 'fly' || Math.hypot(z.x - Q.x, z.y - Q.y) > 1.4) continue; o.stun = Math.max(o.stun, tick + ROOT.stick); T.strike(ctx, f, o, f.hit * 0.25 * T.hide(f, o), 0); if (o.dead) continue; const S = { root: true, q: null, str: 1, wrap: 0, tight: 0.3, by: f.e, at: tick, until: tick + ROOT.stick }; if (o.c) o.c.silk = S; else w.get(o.e, 'Brain').silk = S; (f.nets ??= []).push(o); } }
    if (u < 14 + (Q.n ?? 0)) return true; f.root = null; job.act = null; f.rootAt = tick + ROOT.every + Math.floor(rng() * 30); f.next = tick + 4; return true;
  }
  if (tick < (f.rootAt ??= tick + 10) || f.land >= 0 || f.stun > tick) return false;
  let best = null, bs = 0; for (const o of ctx.crowd.within(p, ROOT.far, f.side)) { if (o.dead || o.max > 420 || o.stun > tick || (o.c?.z ?? 0) > 0.8 || o.how === 'fly') continue; const q = T.at(w, o), d = T.gap(p, q); if (d < ROOT.near) continue; let v = 2 - d * 0.1; for (const z of ctx.crowd.within(q, 1.4, f.side)) if (!z.dead) v++; if (v > bs) { bs = v; best = o; } }
  if (!best) return false; f.root = { t: best, at: tick }; f.spot = null; f.tired = Math.min(1, f.tired + 0.02); return true;
}
// El Amasijo: con la mente. A los livianos los levanta de a varios y los estrella; si no, saca piedras del suelo y se las tira. Si le pegan fuerte mientras tanto, se le cae todo.
const MIND = { near: 2.4, far: 9, lift: 26, every: 64 };
function mind(ctx, f, foes, p, T) {
  const { w, tick, rng, grid } = ctx, job = w.get(f.e, 'Brain').job, L = f.lift, hp = w.get(f.e, 'Health').hp;
  const spare = (o, n) => { o.stun = Math.max(o.stun, tick + n); };
  if (L) {
    const t = tick - L.at; f.wx = f.wy = 0; job.t = t; job.at = L.go; job.act = tick < L.at + 12 ? 'lift' : tick < L.go ? 'hold' : 'fling'; if (L.hp - hp > f.max * 0.05 && tick < L.go) { L.off = true; floatText(p.x, p.y - 3, '¡Blup!'); }
    if (tick <= L.go) for (const o of L.took) { const m = w.get(o.e, 'Mover'), A = m?.aloft; if (!A || A.by !== 'puño') continue; if (o.dead || L.off || tick === L.go) { A.by = null; A.vz = L.off || o.dead ? 0 : -0.3; } else { A.until = tick + 2; A.z = Math.min(2, t * 0.16) + Math.sin(tick * 0.2 + o.e) * 0.1; spare(o, 14); if (tick % 5 === 0) burst(T.at(w, o).x, T.at(w, o).y - A.z, 'mind', rng); } }
    if (L.off) { f.lift = null; job.act = null; f.next = tick + 14; f.liftAt = tick + MIND.every * 2; return true; }
    if (tick < L.go) { if (!L.t.dead) { const q = T.at(w, L.t); L.x = q.x; L.y = q.y; p.face = q.x > p.x ? 1 : -1; } if (!L.took.length) for (let k = 0; k < 3; k++) { const s = tick * 0.12 + k * 2.1; hang(grid, tick, f.e, k, 'rock', p.x + Math.cos(s) * 1.7, p.y + Math.sin(s) * 0.7, Math.min(3, t * 0.18), k); } return true; }
    if (tick === L.go) L.shots = L.took.length ? [] : [0, 1, 2].map(k => throwIt(grid, tick, { k: 'rock', x: p.x + Math.cos(k * 2.1) * 1.6, y: p.y, z: 3 }, L.x + (rng() - 0.5) * 1.6, L.y + (rng() - 0.5) * 1.1));
    if (tick === L.go + 6) for (const o of L.took) if (!o.dead) { const q = T.at(w, o); burst(q.x, q.y, 'dust', rng); thud(grid, q.x, q.y, 1.4); T.strike(ctx, f, o, f.hit * 0.75 * T.hide(f, o), 0.5); }
    for (const s of L.shots) if (!s.done && tick >= s.at + s.T) { s.done = true; thud(grid, s.x1, s.y1, 2); burst(s.x1, s.y1, 'soil', rng); const c = { x: s.x1, y: s.y1 }; for (const o of ctx.crowd.within(c, 2, f.side)) { const d = T.gap(c, T.at(w, o)) - o.a * 0.8; if (o.dead || d > 0.9 || (o.c?.z ?? 0) > 1) continue; T.strike(ctx, f, o, f.hit * 0.45 * T.hide(f, o), 0.35); } }
    if (tick < L.go + 14 || L.shots.some(s => !s.done)) return true; f.lift = null; job.act = null; f.next = tick + 8; f.liftAt = tick + MIND.every + Math.floor(rng() * 30); return true;
  }
  if (tick < (f.liftAt ??= tick + 10) || f.land >= 0 || f.stun > tick) return false;
  let best = null, bs = 0; for (const o of ctx.crowd.within(p, MIND.far, f.side)) { if (o.dead || (o.c?.z ?? 0) > 0.8 || o.how === 'fly' || o.how === 'swim') continue; const q = T.at(w, o), d = T.gap(p, q); let v = 2 - d * 0.08; for (const z of ctx.crowd.within(q, 1.4, f.side)) if (!z.dead) v++; if (v > bs) { bs = v; best = o; } }
  if (!best) return false; const q = T.at(w, best), near = T.gap(p, q) < MIND.near, light = o => o.e != null && !o.c && !o.bug && o.max <= 700 && !w.get(o.e, 'Mover')?.aloft && o.how !== 'swim' && o.how !== 'fly', took = [];
  for (const o of ctx.crowd.within(q, 1.8, f.side)) if (!o.dead && light(o) && took.length < (o.max > 260 ? 1 : 4)) { took.push(o); o.land = -1; o.spot = null; o.shot = false; o.ride = null; rise(w, grid, { e: o.e }, { by: 'puño', until: tick + 2 }); }
  if (!took.length && near) return false; f.lift = { t: best, at: tick, go: tick + MIND.lift, x: q.x, y: q.y, took, shots: [], hp }; f.spot = null; f.tired = Math.min(1, f.tired + 0.02); return true;
}
const JUMP = { near: 1.9, far: 5.4, n: 9, every: 46 };
function pounce(ctx, f, foes, p, T) {
  const { w, tick, rng, A } = ctx, job = w.get(f.e, 'Brain').job, J = f.jump; if (A.sea) return false;
  if (J) {
    const u = (tick - J.at) / JUMP.n; f.wx = f.wy = 0; job.act = 'leap'; if (u < 1) { f.kx = J.vx; f.ky = J.vy; job.pz = Math.sin(u * Math.PI) * 0.85; return true; }
    f.jump = null; job.pz = 0; job.act = null; f.kx = f.ky = 0; job.hitAt = tick; f.next = tick + 8; f.jumpAt = tick + JUMP.every + Math.floor(rng() * 24); burst(p.x, p.y + 0.2, 'dust', rng);
    for (const o of ctx.crowd.within(p, 1.5, f.side)) { const q = T.at(w, o); if (o.dead || (o.c?.z ?? 0) > 1 || T.gap(p, q) - o.a > 0.95) continue; T.strike(ctx, f, o, f.hit * (o === J.t ? 1 : 0.4) * T.hide(f, o), 0.25); if (!o.dead && o.max < 420) o.stun = Math.max(o.stun, tick + (o === J.t ? 22 : 10)); }
    return true;
  }
  if (tick < (f.jumpAt ??= tick + 6) || f.land >= 0 || f.tired > 0.92 || f.stun > tick) return false;
  let best = null, bs = 0; for (const o of ctx.crowd.within(p, JUMP.far, f.side)) { if (o.dead || (o.c?.z ?? 0) > 0.8) continue; const q = T.at(w, o), d = T.gap(p, q); if (d < JUMP.near) continue; let v = 2 - d * 0.1; for (const z of ctx.crowd.within(q, 1.1, f.side)) if (!z.dead) v++; if (v > bs) { bs = v; best = o; } }
  if (!best) return false; const q = T.at(w, best), d = T.gap(p, q), k = Math.max(0, d - 0.7) / d / JUMP.n; f.jump = { t: best, at: tick, vx: (q.x - p.x) * k, vy: (q.y - p.y) * k }; p.face = q.x > p.x ? 1 : -1; f.spot = null; f.tired = Math.min(1, f.tired + 0.02); return true;
}

const worn = k => (ctx, f, by, dmg) => dmg * k;                             // lo que frena la ropa de pelea de cada uno: los nuestros llevan casco y escudo
const thick = (ctx, f, by, dmg) => (by.max > 600 ? dmg : dmg * 0.42);       // el cuero de un mutante
const shell = k => (ctx, f, by, dmg, far) => { f.shut = ctx.tick + 14; return far || by.max > f.max * 5 ? dmg * Math.min(1, k * 1.8) : dmg * k; };   // a uno enorme el caparazón lo frena menos
const INSECT = { bug: 1, many: 1 };
export const KIN = {
  // ---- las otras razas ---- (la vida, sobre 100 de una persona)
  alien: { life: RACES.alien.life, hit: 4, act: hum },
  orc: { life: RACES.orc.life, hit: 13, run: 0.95, bold: 0.28, on(ctx, f, t, dmg, T) { if (t.max < 260 && t.a < 0.62 && roll(ctx, 0.3) && toss(ctx, f, t, 0.2, 0.1, T)) { T.strike(ctx, f, t, 5, 0); if (roll(ctx, 0.3)) floatText(T.at(ctx.w, f).x, T.at(ctx.w, f).y - 1, '¡Grraaa!'); } } },   // como en su círculo de lucha: lo agarra y lo tira
  neander: { life: RACES.neander.life, hit: 12, run: 0.88, bold: 0.18, steady: 0.4 },   // corto de piernas, pero agarra y clava de cerca
  elf: { life: RACES.elf.life, hit: 6, aim: 0.95, run: 1.22, act: kite, guard: (ctx, f, by, dmg, far) => (roll(ctx, far ? 0.15 : 0.3) ? 0 : dmg) },   // esquiva
  dwarf: { life: RACES.dwarf.life, hit: 21, run: 0.8, bold: 0.2, steady: 0.3, guard: (ctx, f, by, dmg) => dmg * 0.7 },   // bajo y macizo: no se lo voltea fácil
  // Sus guerreros se suman abajo (ARMED), con lo de su raza y el arma encima.
  // ---- los mutantes ---- La vida la traen de SPECIES. Nunca se escapan.
  coloso: { hit: 145, guard: thick, every: 30, act: pound, steady: 0.05, tune(f) { f.bold = 1.8; }, on(ctx, f, t, dmg, T) { if (t.max < 400 && roll(ctx, 0.5)) toss(ctx, f, t, 0.26, 0.16, T); } },
  sobek: { hit: 135, guard: thick, every: 32, act: lash, steady: 0.05, tune(f) { f.bold = 1.8; }, on(ctx, f, t) { if (!t.dead && !f.grip && ctx.tick >= (f.gripAt ?? 0) && roll(ctx, t.max < 420 ? 0.6 : 0.3)) f.grip = { t, at: ctx.tick }; } },
  socavon: { hit: 100, guard: (ctx, f, by, dmg) => (f.under ? 0 : by.max > 600 ? dmg : dmg * 0.42), every: 27, act: delve, steady: 0.06, tune(f) { f.bold = 1.8; f.run = (f.run ?? 1) * 0.8; }, on(ctx, f, t, dmg, T) { if (t.max < 400 && roll(ctx, 0.3)) toss(ctx, f, t, 0.2, 0.12, T); } },
  encono: { hit: 88, guard: (ctx, f, by, dmg) => (by.max > 600 ? dmg : dmg * 0.55), every: 24, act: gore, steady: 0.05, tune(f) { f.bold = 1.9; }, on(ctx, f, t, dmg, T) { if (t.max < 400 && roll(ctx, 0.4)) toss(ctx, f, t, 0.24, 0.16, T); } },
  raigon: { hit: 78, guard: (ctx, f, by, dmg) => (by.max > 600 ? dmg : dmg * 0.6), every: 28, act: snare, steady: 0.05, tune(f) { f.bold = 1.8; f.run = (f.run ?? 1) * 0.8; }, on(ctx, f, t, dmg, T) { if (t.max < 400 && roll(ctx, 0.3)) toss(ctx, f, t, 0.18, 0.12, T); } },
  amasijo: { hit: 78, guard: (ctx, f, by, dmg) => (by.max > 600 ? dmg : dmg * 0.6), every: 26, act: mind, steady: 0.1, tune(f) { f.bold = 1.8; f.run = (f.run ?? 1) * 0.85; } },   // blando: las puntas se le hunden y no encuentran nada
  engendro: { hit: 105, guard: (ctx, f, by, dmg) => (by.max > 600 ? dmg : dmg * 0.55), every: 26, act: lob, steady: 0.08, tune(f) { f.bold = 1.8; f.run = (f.run ?? 1) * 0.9; }, on(ctx, f, t, dmg, T) { if (t.max < 400 && roll(ctx, 0.4)) toss(ctx, f, t, 0.22, 0.14, T); } }, lobizon: { hit: 85, guard: (ctx, f, by, dmg) => (by.max > 600 ? dmg : dmg * 0.55), every: 15, act: pounce, steady: 0.12, tune(f) { f.bold = 1.8; f.run = (f.run ?? 1) * 1.15; } }, aracne: { hit: 80, guard: (ctx, f, by, dmg) => (by.max > 600 ? dmg : dmg * 0.6), every: 20, act: weave, steady: 0.15, tune(f) { f.bold = 1.8; }, on(ctx, f, t) { if (!t.dead) { t.limp = ctx.tick + 80; if (t.max < 900) t.tired = Math.min(1, t.tired + 0.18); } } },   // el veneno cansa
  atomo: { hit: 130, guard: thick, every: 38, act: breath, steady: 0.05, tune(f) { f.bold = 1.8; } },
  kraken: { hit: 120, a: 1.4, run: 0.02, ashore: 0.7, sea: 1, guard: thick, every: 24, act: arms, steady: 0.05, s: ['haul', 'grab'], tune(f) { f.bold = 1.8; }, win(ctx, f) { if (f.c.kr) f.c.kr.act = null; f.c.dp = 0.04; f.c.s = 'swim'; }, swim: { a: 1.4, run: 0.06, turn: 0.12, every: 24 } },
  camazotz: { hit: 72, guard: (ctx, f, by, dmg) => (by.max > 600 ? dmg : dmg * 0.6), nimble: 0.12, steady: 0.15, s: ['land', 'dive', 'rise', 'soar'], tune(f) { f.bold = 1.8; if (f.c?.kr) f.c.kr.act = null; }, on(ctx, f, t, dmg, T) { f.c.vh = Math.min(1, f.c.vh + dmg / f.max * 0.25); if (!t.dead && t.max < 420) toss(ctx, f, t, 0.24, 0.2, T); }, fly: { a: 0.75, run: 0.13, turn: 0.2, every: 20, high: 1.9, puff: 0.012 } },   // la sangre lo cura
  // ---- criaturas ----
  mole: { life: 1.6, hit: 0.9, a: 0.13, run: 0.05, every: 9, act: burrow, s: ['walk', 'up'], nimble: 0.1 },   // muerde rapidísimo: come en un cuarto de segundo
  frog: { life: 1.5, hit: 0.4, a: 0.1, run: 0.06, every: 22, act: tongue, hop: [9, 0.22], s: ['walk', 'walk'], nimble: 0.2, swim: { a: 0.12, run: 0.06, turn: 0.3, every: 22 } },
  duck: { life: 6, hit: 2.2, a: 0.15, run: 0.06, every: 16, make: () => ({ land: true }), wet: { land: false }, s: ['walk', 'walk'], swim: { a: 0.18, run: 0.055, turn: 0.2, every: 18 },
    on(ctx, f, t) { if (t.max < f.max * 6) { later(t, ctx.tick + 5); if (roll(ctx, 0.3)) burst(f.c.x, f.c.y - 0.3, 'feather', ctx.rng); } } },   // agarra del cogote y pega con el ala
  tortoise: { life: 40, hit: 3, a: 0.24, run: 0.016, every: 34, s: ['walk', 'ram'], guard: shell(0.3), steady: 0.3, down: 'flip',
    on(ctx, f, t, dmg, T) { if (t.unit === 'tortoise' && roll(ctx, 0.22)) { t.stun = ctx.tick + 160; t.c.flipAt = ctx.tick; } else if (!t.arm && t.a < 0.3 && t.max < 60) { t.kx += (T.at(ctx.w, t).x > T.at(ctx.w, f).x ? 1 : -1) * 0.12; } } },
  turtle: { life: 90, hit: 9, ashore: 0.4, a: 0.3, run: 0.012, every: 30, s: ['crawl', 'crawl'], guard: shell(0.45), steady: 0.4, swim: { a: 0.36, run: 0.075, turn: 0.14, every: 30 } },
  bat: { life: 0.7, hit: 0.7, nimble: 0.25, clings: 1, s: ['fly', 'fly', 'fly', 'fly'], fly: { a: 0.11, run: 0.12, turn: 0.36, every: 26, high: 1.3, puff: 0.035 } },
  swallow: { life: 0.7, hit: 0.45, nimble: 0.3, s: ['walk', 'swoop', 'fly', 'fly'], fly: { a: 0.1, run: 0.17, turn: 0.26, every: 30, high: 1.5, puff: 0.025 } },
  // ---- peces ---- El grande embiste y muerde; la piraña arranca un pedacito, se corre y vuelve: con sangre en el agua van todas al mismo.
  fish: { k: 'pfish', life: 2.5, hit: 0.7, a: 0.16, many: 1, sea: 1, dry: 900, make: k => ({ sp: [3, 9, 8, 3][k % 4], sz: 0.95, hx: 1, hy: 0 }), swim: { a: 0.17, run: 0.1, turn: 0.26, every: 24 } },
  piranha: { k: 'pfish', life: 1.2, hit: 1.8, a: 0.14, many: 1, sea: 1, dry: 700, pack: 1, make: () => ({ sp: 5, sz: 0.85, hx: 1, hy: 0 }), swim: { a: 0.14, run: 0.1, turn: 0.32, every: 15 },
    on(ctx, f, t, dmg, T) { T.hurt(ctx, t, dmg * Math.min(1.2, (1 - (t.hp ?? t.max) / t.max) * 1.6), f); } },
  // ---- insectos y arañas ----
  bee: { ...INSECT, life: 0.3, hit: 0.35, pack: 1, nimble: 0.35, make: () => ({ role: 'worker' }), s: ['sit', 'fly', 'fly', 'fly'], fly: { a: 0.045, run: 0.095, turn: 0.4, every: 24, high: 0.95, puff: 0.012 },
    on(ctx, f, t, dmg, T) { if (t.bug) return; t.dose = Math.min(60, t.dose + 0.09); t.poisoner = f; f.by = null; T.hurt(ctx, f, 9, t); } },   // en piel gruesa el aguijón queda clavado, y ella muere
  ant: { ...INSECT, life: 0.15, hit: 0.06, a: 0.05, run: 0.042, every: 16, act: climb, make: () => ({ role: 'worker', dir: 1, p: 1 }), s: ['walk', 'walk'], on: hold },
  termite: { ...INSECT, life: 0.15, hit: 0.05, a: 0.05, run: 0.032, every: 18, act: climb, make: k => ({ role: k % 3 ? 'worker' : 'soldier' }), s: ['walk', 'swarm'], tune(f) { if (f.c.role === 'soldier') { f.hit = 0.16; f.max = 0.24; } }, on: hold },   // una de cada tres, soldado: cabeza grande y tijeras
  torito: { ...INSECT, life: 1.6, hit: 0.22, a: 0.085, run: 0.026, every: 30, s: ['walk', 'push'], guard: (ctx, f, by, dmg) => (by.bug ? dmg * 0.35 : dmg), steady: 0.4,
    on(ctx, f, t, dmg, T) { if (f.c.sex === 'M' && t.bug && roll(ctx, 0.6)) toss(ctx, f, t, 0.1, 0.05, T) && (t.stun = ctx.tick + 40); } },
  isoca: { ...INSECT, life: 0.7, hit: 0.14, a: 0.08, run: 0.01, every: 34, make: () => ({ g: 1 }), s: ['walk', 'walk'] },
  beetle: { ...INSECT, life: 1, hit: 0.28, a: 0.075, run: 0.036, every: 22, s: ['walk', 'hunt'], guard: (ctx, f, by, dmg) => (by.bug ? dmg * 0.45 : dmg) },
  caterpillar: { ...INSECT, life: 0.4, hit: 0.05, a: 0.08, run: 0.012, every: 30, make: k => ({ c: k % 4 }), s: ['crawl', 'crawl'], guard(ctx, f, by, dmg) { if (by.bug && roll(ctx, 0.4)) { later(by, ctx.tick + 26); by.limp = ctx.tick + 40; } return dmg; } },   // se sacude y escupe verde: el que la mordió tiene que limpiarse
  dragonfly: { ...INSECT, life: 0.6, hit: 0.4, nimble: 0.4, clings: 1, make: () => ({ sz: 1.1, ripe: 0 }), s: ['sit', 'fly', 'fly', 'fly'], fly: { a: 0.075, run: 0.15, turn: 0.42, every: 18, high: 1, puff: 0.012 } },
  nymph: { ...INSECT, life: 0.5, hit: 0.34, a: 0.075, run: 0.014, every: 26, make: () => ({ g: 1, wet: false }), s: ['creep', 'strike'], arm: 1.9 },   // dispara la mandíbula de abajo: llega el doble de lejos
  hopper: { ...INSECT, life: 0.7, hit: 0.16, a: 0.075, run: 0.05, every: 28, hop: [8, 0.3], nimble: 0.25, make: () => ({ young: false }), s: ['sit', 'sit'],
    on(ctx, f, t, dmg, T) { const s = T.at(ctx.w, f).x > T.at(ctx.w, t).x ? 1 : -1; f.kx += s * 0.22; if (t.bug) t.kx -= s * 0.1; f.spot = null; } },   // patada con las espinas, y salta para atrás
  cricket: { ...INSECT, life: 0.6, hit: 0.18, a: 0.07, run: 0.04, every: 20, hop: [8, 0.18], nimble: 0.2, make: () => ({ young: false }), s: ['sit', 'sit'], win(ctx, f) { if (f.c.sex === 'M') f.c.sing = ctx.tick + 20; } },
  spider: { ...INSECT, life: 0.5, hit: 0.12, a: 0.07, run: 0.05, every: 30, nimble: 0.2, make: k => ({ g: 1, web: null, young: false, c: k % 4, sz: 1 }), s: ['walk', 'walk'],
    on(ctx, f, t, dmg, T) { if (t.max < 3) { t.dose = Math.min(4, t.dose + 0.4); t.poisoner = f; later(t, ctx.tick + 24); t.limp = ctx.tick + 80; } else t.dose = Math.min(60, t.dose + 0.02); } },   // el veneno afloja al insecto; a una persona casi no le hace nada
};
// Los guerreros de cada raza. El garrote voltea; el martillo pasa a través del escudo y deja aturdido; la guja alcanza a varios de una barrida (render/race-arms.js).
const daze = (ctx, t, p, n) => { if (!t.dead && t.max < 260 && roll(ctx, p)) { t.stun = Math.max(t.stun, ctx.tick + n); t.land = -1; t.limp = ctx.tick + n * 2; later(t, ctx.tick + n); burst(t.c?.x ?? ctx.w.get(t.e, 'Position').x, (t.c?.y ?? ctx.w.get(t.e, 'Position').y) - 0.6, 'spark', ctx.rng); } };
Object.assign(KIN, {
  orcclub: { ...KIN.orc, hit: 28, guard: worn(0.68), on(ctx, f, t, dmg, T) { if (t.max < 260 && t.a < 0.62 && roll(ctx, 0.3)) toss(ctx, f, t, 0.18, 0.13, T); else daze(ctx, t, 0.25, 12); } },
  orcspear: { ...KIN.orc, hit: 24, on: null, guard: worn(0.85) },
  dwarfhammer: { ...KIN.dwarf, hit: 27, guard: worn(0.58), on(ctx, f, t) { daze(ctx, t, 0.4, 14); } },
  dwarfcross: { ...KIN.dwarf, hit: 9, aim: 0.95 },
  elfblades: { ...KIN.elf, hit: 18, guard: (ctx, f, by, dmg, far) => (roll(ctx, far ? 0.18 : 0.45) ? 0 : dmg * 0.78) },   // con una hoja tapa mientras pega con la otra
  elfglaive: { ...KIN.elf, hit: 21, guard: (ctx, f, by, dmg, far) => (roll(ctx, far ? 0.15 : 0.3) ? 0 : dmg * 0.85) },
  alienray: { life: RACES.alien.life, hit: 4, guard: worn(0.75), act: ray },
});
function hold(ctx, f, t) { if (t.bug || t.max < 3) { later(t, ctx.tick + 4); t.limp = ctx.tick + 12; } }   // la agarran de una pata: casi no se puede mover
// Quiénes quedan afuera, y por qué: no tienen con qué pegar o no se mueven del lugar.
export const PEACEFUL = new Set(['coral', 'clam', 'urchin', 'krill', 'worm', 'maggot', 'wriggler', 'butterfly', 'fly', 'mosquito']);
export const kinOf = f => KIN[f.unit] ?? null;
export const tiny = f => !!f.bug;
// Los de a saltos, el que tiene el caparazón cerrado o está patas para arriba: lo que se ve, después de moverse.
export function shape(ctx, f) {
  const K = kinOf(f); if (!K || !f.c || f.c.gone || f.c.aloft) return;
  if (K.hop && f.how !== 'swim') { const up = hop(ctx, f, ...K.hop); if (f.c.k === 'frog') f.c.s = up ? 'hop' : 'walk'; }
  if (f.unit === 'tortoise') { if (ctx.tick < f.stun) { f.c.s = 'flip'; f.c.tip = 0; } else if (ctx.tick < f.shut && f.land < 0) { f.c.s = 'shell'; f.c.t = 60; } }
}
