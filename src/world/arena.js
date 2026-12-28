// El simulador de peleas (Mundo nuevo → Pelea): de dos a seis bandos en un campo abierto, todos contra todos, y a ver quién queda en pie.
//
// No es un mundo: no se guarda, nadie nace, come ni envejece, y no da logros. Pero los que pelean son los mismos seres del juego, con su vida, su
// golpe (DEFENSE en ai/fight.js, las armas en military.js) y su carácter: acá no hay una tabla aparte que diga quién gana. Una especie nueva que
// tenga su herramienta en Vida y su línea en DEFENSE aparece sola en la lista.
//
// Cada uno (grid.arena.list) elige a quién ir, se busca un lugar libre alrededor (a uno grande lo rodean varios, pero no todos: los demás esperan su
// turno), pega cuando lo tiene a mano y se cansa. Nadie pega de lejos salvo el arquero. A mano limpia a un animal grande se le hace muy poco: el cuero,
// el pelo y el músculo se comen la piña. El golpe del grande, en cambio, tira al que le da y puede alcanzar a más de uno.
//
// Escaparse no termina la pelea: el que huye sigue en el campo hasta que sale por el borde, y cada rival decide si lo corre (wants). Al que
// nadie sigue le puede volver el coraje (rally). Termina cuando no queda nadie enfrente, o cuando los que huyen ya están lejos y nadie los corre.
import { luckOf, times } from './luck.js';
import { SPECIES } from '../data/species.js';
import { spawnAnimal } from '../entities/spawn.js';
import { DEFENSE, BODY } from '../ai/fight.js';
import { mindOf, setNow } from '../ai/mind.js';
import { muzzleOf } from '../ai/reach.js';
import { FOODWEB } from '../data/foodweb.js';
import { burst, floatText } from '../core/fx.js';
import { hash } from '../core/rng.js';
import { fbm } from './noise.js';
import { B } from './biomes.js';
import { halfLong } from './bodies-apart.js';
import { attackOf, defenseOf } from './military.js';
import { SHIELD, guardHit } from './shield.js';
import { aim, shotLands, arrowDamage, bowOdds, RANGE } from './bow.js?v=545';
import { adopt, die, mindOfC, release } from './critter-mind.js';
import { bindCritters, sweepCritters } from './critter-store.js';
import { leaveRemains } from './remains.js';
import { newCritterState } from './critter-life.js';

// Los bandos que puede haber. ink: el color de las letras que van encima. El número de un bando es su lugar acá, así que no cambia de color si se saca otro.
export const SIDES = [{ name: 'Rojo', color: '#d8483c', ink: '#fff' }, { name: 'Azul', color: '#3f7fd6', ink: '#fff' }, { name: 'Amarillo', color: '#e9bf2f', ink: '#2b1d05' }, { name: 'Violeta', color: '#9a56d2', ink: '#fff' }, { name: 'Verde', color: '#1f9d63', ink: '#fff' }, { name: 'Blanco', color: '#eef0ea', ink: '#2b1d05' }];
export const MOST = 200;                                                   // cuántos entran por bando
export const ALL = 400;                                                    // y entre todos: más que eso ya no va a 60 cuadros
export const PLACES = [['meadow', 'Pradera'], ['savanna', 'Sabana'], ['desert', 'Desierto'], ['frost', 'Nieve']];
// La gente, con lo que lleva puesto. xp: ya pelearon antes.
export const PEOPLE = [
  { id: 'man', label: 'Hombre', many: 'hombres', sex: 'M' },
  { id: 'woman', label: 'Mujer', many: 'mujeres', sex: 'F' },
  { id: 'spear', label: 'Lancero', many: 'lanceros', sex: 'M', soldier: { xp: 40, weapon: 'lanza', shield: SHIELD.lasts } },
  { id: 'sword', label: 'Espadachín', many: 'espadachines', sex: 'M', soldier: { xp: 40, weapon: 'espada', shield: SHIELD.lasts } },
  { id: 'bow', label: 'Arquero', many: 'arqueros', sex: 'M', arrows: 24 },
];
const FOLK = Object.fromEntries(PEOPLE.map(p => [p.id, p]));
// Los que no pueden pelear en tierra: viven en el agua, o pelean volando.
const NOT_HERE = new Set(['whale', 'orca', 'shark', 'octopus', 'seaotter', 'eagle', 'owl', 'vulture', 'heron', 'parrot', 'toucan', 'human']);
export const canFight = t => t.cat === 'life' && !NOT_HERE.has(t.id) && (t.spawn ? !!SPECIES[t.spawn] : !!(DEFENSE[t.bug] && BODY[t.bug]));
// Lo que corre cada criatura chica en una pelea, en casillas por tick (una persona: 0,09). Las demás especies lo traen en SPECIES.
const RUN = { polar: 0.11, jaguar: 0.15, caiman: 0.065, monkey: 0.11, anteater: 0.06, seal: 0.03, penguin: 0.035, crab: 0.045, scorpion: 0.045, hedgehog: 0.035, sloth: 0.01, chameleon: 0.01, tortoise: 0.008 };
// La mitad del largo del cuerpo (bodies-apart.js tiene los de los grandes).
const LONG = { polar: 0.46, seal: 0.36, penguin: 0.14, sloth: 0.2, jaguar: 0.42, anteater: 0.4, caiman: 0.55, monkey: 0.15, scorpion: 0.09, chameleon: 0.1, hedgehog: 0.13, crab: 0.12, tortoise: 0.22 };
const ARM = { fists: 0.5, chop: 0.42, thrust: 0.68 };                      // lo mismo que en melee.js
const FIST = 6;                                                            // una piña, en vida (una persona tiene 100)
const HANDS = 90;                                                          // a uno con más vida que esto, la mano limpia le hace cada vez menos
// Las ganas de correr al que huye, de 0 a 1. El que caza no puede ver correr a alguien sin salir atrás; el gorila sigue al que escapa y lo muerde de atrás, en
// la pierna o donde lo agarra (berggorilla.org); el elefante, el toro y el jabalí cargan un trecho; los demás se conforman con que se vaya. La gente, según el arma.
const URGE = { gorilla: 0.72, lion: 0.72, wolf: 0.8, dog: 0.7, bear: 0.66, polar: 0.72, jaguar: 0.68, caiman: 0.3, ratel: 0.7, elephant: 0.62, boar: 0.6, cerdoli: 0.5, cow: 0.42, moose: 0.45, human: 0.6, goat: 0.25, sheep: 0.15, deer: 0.12, rabbit: 0, mouse: 0, chicken: 0.15 };
// Lo que lo cansa cada paso de carrera: el lobo, el perro y la gente aguantan mucho; los pesados y los que cazan de un pique, poco.
const PUFF = { wolf: 0.0006, dog: 0.0007, human: 0.0011, lion: 0.0026, jaguar: 0.0026, gorilla: 0.0016, bear: 0.0014, polar: 0.0016, elephant: 0.0016, caiman: 0.004 };
const CALM = 15;                                                           // un segundo y medio sin que nadie corra a los que huyen: los dejaron ir
const AWAY = 9;                                                             // a esta distancia, en casillas, el que huye ya está lejos
const REST = 10 * 60 * 3;                                                  // 3 minutos sin que nadie toque a nadie: empate

// ---- el campo ----
// Una isla ovalada y pareja, con árboles solo en el borde.
export const FIELD = { W: 96, H: 72, x: 48, y: 36, rx: 33, ry: 22 };
export function arenaTerrain({ seed, sea, place = 'meadow' }) {
  const { W, H, x: cx, y: cy, rx, ry } = FIELD, n = W * H, elev = new Float32Array(n), moist = new Float32Array(n), painted = new Uint8Array(n);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = Math.hypot((x - cx) / (rx + 6), (y - cy) / (ry + 6)) + (fbm(x * 0.09, y * 0.09, seed, 4) - 0.5) * 0.32, i = y * W + x, flat = sea + (1 - sea) * 0.2;
    elev[i] = Math.max(0, Math.min(flat, flat + (0.93 - d) * 1.1));
    moist[i] = place === 'savanna' ? 0.3 : 0.47;
    if (place === 'desert' || place === 'frost') painted[i] = B[place];
  }
  return { W, H, seed, elev, moist, bio: new Uint8Array(n), stats: null, painted, volcanoes: [], groves: [] };
}
const inField = (x, y, k = 0.9) => Math.hypot((x - FIELD.x) / FIELD.rx, (y - FIELD.y) / FIELD.ry) < k;
// Saca del medio todo lo que estorba: troncos, matas y piedras.
export function clearField(grid) {
  for (let y = 0; y < grid.h; y++) for (let x = 0; x < grid.w; x++) {
    if (!inField(x, y)) continue;
    const i = y * grid.w + x;
    grid.tree[i] = 0; grid.cleared[i] = 1; grid.bush[i] = 0; grid.berries[i] = 0; if (grid.herb) grid.herb[i] = 0; if (grid.ore) grid.ore[i] = 0;
  }
  grid.bushList = grid.bushList.filter(i => grid.bush[i]); grid.treeVersion = (grid.treeVersion ?? 0) + 1;
}

// ---- los bandos ----
// setup: { sides: [[[unidad, cuántos, nombres?], …], […], null], place, mode: 'end' (hasta el final) | 'own' (cada uno decide si se escapa) }. Un bando null o vacío no juega.
// nombres: los que escribió quien juega, uno por criatura y en orden; las que no tienen quedan como siempre.
export function startArena(w, grid, rng, setup, tick) {
  bindCritters(grid, w); grid.critterState ??= newCritterState(); grid.critters.length;
  const A = grid.arena = { setup, list: [], tally: [], from: tick, hitAt: tick, chaseAt: tick, over: null, own: setup.mode === 'own' };
  const teams = [];
  setup.sides.forEach((units, side) => {
    const all = (units ?? []).flatMap(([id, n, own]) => Array.from({ length: Math.min(MOST, n) }, (_, k) => { const f = enlist(w, grid, rng, id, side, k, tick); if (f && own?.[k]) baptize(w, f, own[k]); return f; })).slice(0, MOST).filter(Boolean);
    if (all.length) teams.push({ side, all }); A.list.push(...all);
  });
  for (let i = A.list.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [A.list[i], A.list[j]] = [A.list[j], A.list[i]]; }   // en cada paso va uno de cada bando, mezclados: si no, el primero pegaba siempre antes
  A.home = homes(teams, rng); lineUp(w, teams, A.home);
  A.tally = SIDES.map((_, s) => { const n = A.list.filter(f => f.side === s).length; return { all: n, up: n, fled: 0, loose: 0, hp: 1 }; });
  return A;
}
function baptize(w, f, name) { f.name = name; const p = f.c ? null : w.get(f.e, 'Person'); if (p) p.name = name; }
function enlist(w, grid, rng, unit, side, k, tick) {
  const F = FOLK[unit], x = FIELD.x, y = FIELD.y, sex = F?.sex ?? (k % 2 ? 'F' : 'M');
  let e, c = null, kind = 'human';
  if (F) {
    e = spawnAnimal(w, rng, 'human', x, y, { ageFrac: 0.18 + rng() * 0.12, sex });
    w.get(e, 'Genes').color = shade(SIDES[side].color, rng);
    if (F.soldier) w.add(e, 'Soldier', { kills: 0, ...F.soldier });
    if (F.arrows) w.add(e, 'Bow', { uses: 1e6, arrows: F.arrows });
  } else if (SPECIES[unit]) { kind = unit; e = spawnAnimal(w, rng, unit, x, y, { ageFrac: 0.35 + rng() * 0.15, sex }); }
  else if (BODY[unit]) {
    kind = unit; c = { k: unit, x, y, z: 0, s: 'walk', t: 0, sex, face: 1, ph: rng() * 6, tx: x, ty: y, sz: 1, born: tick - 1e5, first: 1, vh: 1, vf: 0.8, ve: 1, vw: 1 };
    grid.critters.push(c); adopt(w, c, grid.critters, tick); e = c.e;
  } else return null;
  const D = DEFENSE[kind], S = F?.soldier, a = c ? LONG[kind] ?? 0.3 : halfLong(w, e), size = c ? c.sz : w.get(e, 'Genes')?.size ?? 1, arm = F ? (S ? S.weapon === 'lanza' ? 'thrust' : 'chop' : 'fists') : null;
  const f = { e, c, side, unit, kind, luck: Math.floor(rng() * 1e6), a: F ? 0.2 : a * size, b: F ? 0.18 : 0.07 + a * size * 0.22, arm, bow: !!F?.arrows, reach: F ? ARM[arm] : (c ? a : muzzleOf(w, e)) * 0.9 * size,
    hit: F ? (S ? attackOf(w.get(e, 'Soldier')) : FIST) : (sex === 'M' && D?.male ? D.male : D?.hit ?? 2) * size, venom: D?.venom ?? 0, max: c ? BODY[kind] : w.get(e, 'Health').max,
    run: c ? RUN[kind] ?? 0.09 : SPECIES[kind].run * (w.get(e, 'Genes')?.speed ?? 1), bold: (c ? mindOfC(c) : mindOf(w, e))?.bold ?? 0.5,
    // luck: su número de la suerte. Reparte turnos y lugares; con el de la entidad, cada bando llevaba siempre los mismos y uno ganaba más
    foe: null, spot: null, next: 0, land: -1, tired: 0, kx: 0, ky: 0, vx: 0, vy: 0, think: 0, downs: 0, dose: 0, by: null, flee: false, dead: false, after: null, tire: 0, limp: 0, stand: 0, ran: 0, backs: 0 };
  f.wide = a >= 0.7 ? 4 : a >= 0.4 && f.hit >= 20 ? 2 : 1;                  // a cuántos alcanza de un golpe
  f.pace = Math.round(F ? (S ? 19 : 15) : 11 + a * 17);                    // cada cuánto pega, descansado
  if (!c) w.get(e, 'Brain').job = { type: 'Arena' };
  return f;
}
const shade = (hex, rng) => { const k = 0.86 + rng() * 0.26; return '#' + [1, 3, 5].map(i => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k)).toString(16).padStart(2, '0')).join(''); };
// En fila, mirando al centro: adelante los que pelean de cerca, atrás los arqueros. Los grandes ocupan más lugar.
// Con dos bandos, uno a cada lado. Con más, en ronda alrededor del centro, a la misma distancia uno del otro (gap cuenta un poco más lo vertical).
const START = { 3: Math.PI, 4: Math.PI * 1.25, 5: Math.PI, 6: Math.PI };    // nunca justo arriba o abajo: pelean de costado
function homes(teams, rng) {                                                    // hacia qué lado del campo está cada bando (y hacia dónde escapa)
  const n = teams.length, out = [], first = n < 3 ? 0 : Math.floor(rng() * n);   // en la ronda, el lugar de cada uno se sortea: los de arriba ganaban más seguido
  teams.forEach((T, i) => { const a = START[n] + (i + first) / n * Math.PI * 2; out[T.side] = n < 3 ? [i ? 1 : -1, 0] : [Math.cos(a), Math.sin(a) / 1.15]; });
  return out;
}
function lineUp(w, teams, home) {
  const few = teams.length < 3, blocks = teams.map(({ all, side }) => ({ h: home[side], ...ranks(all, FIELD.ry * (few ? 1.25 : 0.7)) }));
  if (few) { for (const b of blocks) for (const [f, x, y] of b.spots) place(w, f, FIELD.x + b.h[0] * (5 + x), FIELD.y + y, -b.h[0]); return; }
  let r = 6; const apart = () => blocks.every((p, i) => blocks.every((q, j) => j <= i || Math.max(Math.abs(p.h[0] - q.h[0]) * r - (p.wide + q.wide) / 2, Math.abs(p.h[1] - q.h[1]) * r - (p.tall + q.tall) / 2) >= 5));
  while (r < 19 && !apart()) r += 0.5;
  for (const b of blocks) { const dir = b.h[0] < 0 ? -1 : 1; for (const [f, x, y] of b.spots) place(w, f, FIELD.x + b.h[0] * r + dir * (x - b.wide / 2), FIELD.y + b.h[1] * r + y, -dir); }
}
// Las filas de un bando: [quién, a cuánto del frente, a qué altura], y lo que ocupa.
function ranks(all, most) {
  const spots = [], tall = Math.min(most, Math.max(3, Math.sqrt(all.reduce((s, f) => s + (f.a * 2 + 0.25) * (f.b * 2 + 0.3), 0) * 2.6)));
  const order = [...all].sort((p, q) => p.bow - q.bow || q.a - p.a); let x = 0, y = 0, col = [], wide = 0, high = 0;
  const close = () => { const h = col.reduce((s, f) => s + f.b * 2 + 0.3, 0); let at = -h / 2; high = Math.max(high, h); for (const f of col) { const g = f.b + 0.15; at += g; spots.push([f, x + wide, at]); at += g; } x += wide * 2 + 0.25; col = []; y = 0; wide = 0; };
  for (const f of order) { const h = f.b * 2 + 0.3; if (col.length && (y + h > tall || f.bow !== col[0].bow)) close(); col.push(f); y += h; wide = Math.max(wide, f.a); }
  if (col.length) close();
  return { spots, wide: x, tall: high };
}
function place(w, f, x, y, face) {
  const p = at(w, f), j = hash(f.luck, 3, 9) - 0.5; p.x = x + j * 0.16; p.y = y + (hash(f.luck, 5, 9) - 0.5) * 0.1; p.face = face;
  if (f.c) { f.c.tx = p.x; f.c.ty = f.c.y; f.c.rx = null; } else p.dir = 'side';
}
// Dónde está parado. Las criaturas chicas se dibujan justo en su punto y los grandes un poco más abajo: acá se miden todos igual.
const FEET = 0.35;
class Feet { constructor(c) { this.c = c; } get x() { return this.c.x; } set x(v) { this.c.x = v; } get y() { return this.c.y - FEET; } set y(v) { this.c.y = v + FEET; } get face() { return this.c.face; } set face(v) { this.c.face = v; } }
const at = (w, f) => f.c ? f.pt ??= new Feet(f.c) : w.get(f.e, 'Position');

// ---- un paso de la pelea ----
export function arenaSystem(w, grid, rng, tick) {
  const A = grid.arena, ctx = { w, grid, rng, tick, A }; setNow(tick, false);
  const live = [];
  for (const f of A.list) {
    if (f.dead) continue;
    const hp = hpOf(w, f); if (hp <= 0) { fall(ctx, f); continue; }
    f.hp = hp; if (f.dose > 0) { const v = Math.min(f.dose, 0.05); f.dose -= v; if (hurt(ctx, f, v, f.poisoner)) continue; }
    live.push(f);
  }
  const claims = new Map();                                                // a quién rodean, y en qué lugares
  for (const f of live) if (f.foe && !f.foe.dead && !f.foe.gone && f.spot) (claims.get(f.foe) ?? claims.set(f.foe, []).get(f.foe)).push(f);
  const foes = A.tally.map(() => []); for (const f of live) if (!f.gone && !f.flee) for (let s = 0; s < foes.length; s++) if (s !== f.side) foes[s].push(f);   // para cada bando, todos los demás
  const loose = A.tally.map(() => []); if (A.own) for (const f of live) if (!f.gone && f.flee) for (let s = 0; s < loose.length; s++) if (s !== f.side) loose[s].push(f);   // los rivales que se están escapando
  ctx.loose = loose;
  if (!A.over) for (const f of live) if (!f.gone && !f.dead) act(ctx, f, foes[f.side], claims);
  for (const f of live) if (f.gone) { const p = at(w, f), go = tick - f.left < 80 && !airborne(w, f); f.wx = go ? p.x - FIELD.x : 0; f.wy = go ? p.y - FIELD.y : 0; }   // sigue de largo un trecho, hasta perderse entre los árboles
  if (A.over) for (const f of live) if (f.gone) continue; else if (f.flee) { f.wx = f.wy = 0; if (!airborne(w, f)) run(ctx, f, at(w, f)); } else rest(ctx, f);   // el que se escapaba no se para a mirar
  settle(ctx, live);
  for (const f of A.list) if (!f.dead && hpOf(w, f) <= 0) fall(ctx, f);
  sweepCritters(c => { if (c._H && c._H.hp <= 0) leaveRemains(w, grid, c, tick); release(w, c); });
  score(ctx);
}
const hpOf = (w, f) => f.c ? (f.c.gone ? 0 : (f.c.vh ?? 1) * f.max) : w.get(f.e, 'Health')?.hp ?? 0;
const airborne = (w, f) => f.c ? !!f.c.aloft : !!(w.get(f.e, 'Mover')?.aloft || w.get(f.e, 'Mover')?.swim || w.get(f.e, 'Mover')?.out);
const gap = (p, q) => Math.hypot(p.x - q.x, (p.y - q.y) * 1.15);

function act(ctx, f, foes, claims) {
  const { w, tick, rng, A } = ctx, p = at(w, f), job = f.c ? null : w.get(f.e, 'Brain')?.job;
  f.wx = f.wy = 0; if (airborne(w, f)) return;
  if (A.own && tick % 15 === f.luck % 15 && !f.flee && tick >= f.stand && scared(ctx, f, foes)) { f.flee = true; f.ran = tick; }
  if (f.flee && tick % 15 === f.luck % 15 && rally(ctx, f, p, foes)) { f.flee = false; f.backs++; f.stand = tick + 150; f.think = 0; }
  if (f.flee) return run(ctx, f, p);
  if (f.after && (f.foe !== f.after || f.after.dead || f.after.gone || !f.after.flee)) f.after = null;
  if (f.land >= 0) { pose(ctx, f, job, true); if (f.after && !f.after.dead) { const q = at(w, f.after); if (Math.abs(q.x - p.x) > f.after.a * 0.85 + f.reach * 0.6) { f.wx = q.x - p.x; f.wy = q.y - p.y; } } if (tick >= f.land) { f.land = -1; lands(ctx, f, p, foes); } return; }   // el golpe ya salió
  if (f.shot) { const q = (f.foe && at(w, f.foe)) ?? p, r = shotLands(ctx, f.e, job, q.x, q.y); if (r == null) return; f.shot = false; f.next = tick + 12 + Math.round(f.tired * 10); if (r && f.foe && !f.foe.dead) strike(ctx, f, f.foe, arrowDamage(rng) * hide(f, f.foe), 0.05, true); return; }
  if (!f.foe || f.foe.dead || f.foe.gone || (f.foe.flee && f.after !== f.foe) || tick >= f.think) choose(ctx, f, p, foes, claims);
  const t = f.foe; if (t?.flee) { f.after = t; A.chaseAt = tick; }
  if (!t) { f.spot = null; pose(ctx, f, job, false); return; }
  const q = at(w, t), d = gap(p, q);
  if (f.bow && w.get(f.e, 'Bow')?.arrows > 0 && d > 1.4) {                 // el arquero tira de lejos mientras le queden flechas
    if (d > RANGE) { f.wx = q.x - p.x; f.wy = q.y - p.y; pose(ctx, f, job, false); return; }
    pose(ctx, f, job, false); if (tick < f.next) return;
    aim(ctx, f.e, job, q.x, q.y, rng() < bowOdds(0.78 + Math.min(0.15, t.a * 0.2), d) * (1 - f.tired * 0.2)); f.shot = true; f.tired = Math.min(1, f.tired + 0.02); return;
  }
  const L = t.a * 0.85 + f.reach;
  if (f.after && !near(f, p, t, q, L)) {                                   // corriéndolo: derecho a donde va a estar, por el lado del que viene
    const back = p.x < q.x ? -1 : 1, lead = Math.min(6, d * 3); pose(ctx, f, job, false); f.spot = null;
    f.wx = q.x + t.vx * lead + back * L * 0.7 - p.x; f.wy = q.y + t.vy * lead - p.y; f.dash = true; return;
  }
  if (near(f, p, t, q, L)) {
    look(f, p, q); f.busy = tick; pose(ctx, f, job, true);
    if (tick >= f.next) swing(ctx, f, job);
    return;
  }
  // todavía no le llega: va a su lugar, o espera que se haga uno
  if (!f.spot || tick % 8 === f.luck % 8) f.spot = freeSpot(ctx, f, p, t, q, L, claims);
  pose(ctx, f, job, false);
  if (f.spot) { const [ox, oy] = f.spot; f.wx = q.x + ox - p.x; f.wy = q.y + oy - p.y; const s = Math.hypot(f.wx, f.wy); if (s < 0.05) look(f, p, q); return; }
  const R = t.a + 0.95 + (f.luck % 6) * 0.28, k = d - R, turn = f.luck % 2 ? 0.35 : -0.35; look(f, p, q);
  if (Math.abs(k) > 0.25) { const m = k > 0 ? 1 : -0.6; f.wx = (q.x - p.x) / (d || 1) * m; f.wy = (q.y - p.y) / (d || 1) * m; } else if ((tick >> 5) % 3 === f.luck % 3) { f.wx = -(q.y - p.y) / d * turn; f.wy = (q.x - p.x) / d * turn; f.walk = true; }   // le da vueltas
}
// ¿Lo tiene a mano? De costado: a uno que está justo arriba o abajo no se le pega, salvo al que viene corriendo de atrás.
const near = (f, p, t, q, L) => Math.abs(p.x - q.x) <= L + 0.12 && (f.after === t || Math.abs(p.x - q.x) > Math.min(0.16, L * 0.35)) && Math.abs(p.y - q.y) <= t.b + 0.3 + f.b;
const look = (f, p, q) => { if (Math.abs(q.x - p.x) > 0.04) p.face = q.x > p.x ? 1 : -1; if (!f.c) p.dir = 'side'; };
// A quién va: el más cercano, pero si a ese ya lo tienen rodeado prefiere otro. Al que le está pegando no lo suelta porque sí.
function choose(ctx, f, p, foes, claims) {
  let best = null, bd = Infinity;
  for (const t of foes) {
    if (t.dead || t.gone) continue;
    const q = at(ctx.w, t); if (!q) continue;
    const room = 2 * Math.max(1, Math.round((t.b * 2 + 0.6) / 0.32)), n = claims.get(t)?.length ?? 0, mine = f.foe === t && f.spot;
    const d = gap(p, q) + (mine ? -0.6 : f.bow ? 0 : Math.max(0, n / room - 0.6) * 3 + (n >= room ? 3 : 0));
    if (d < bd) { bd = d; best = t; }
  }
  if (bd > 4) for (const t of ctx.loose[f.side]) {                          // nadie que le haga frente ahí cerca: ¿corre al que se escapa?
    if (t.dead || t.gone) continue;
    const d = gap(p, at(ctx.w, t)) + (f.after === t ? -1.5 : Math.min(4, (claims.get(t)?.length ?? 0) * 0.5));
    if (d < bd && wants(ctx, f, t, d)) { bd = d; best = t; }
  }
  if (best !== f.foe) { f.spot = null; f.foe = best; }
  f.think = ctx.tick + 14 + f.luck % 9;
}
// ¿Sale atrás del que huye? Lo decide él: las ganas de su especie, su coraje, lo entero que está y si le parece que lo alcanza. El que ya lo viene corriendo insiste más.
function wants(ctx, f, t, d) {
  if (ctx.tick < f.tire) return false;
  if (f.bow && ctx.w.get(f.e, 'Bow')?.arrows > 0 && d < RANGE) return true;   // al arquero le alcanza con tenerlo a tiro
  const urge = URGE[f.kind] ?? [0, 0.15, 0.25, 0.5, 0.65][FOODWEB[f.kind]?.level] ?? 0.3, on = f.after === t, pace = fast(ctx, f) / Math.max(0.005, fast(ctx, t));
  const will = urge + (f.bold - 0.5) * 0.4 + (hash(f.luck, t.luck, 7) - 0.5) * 0.12 + (on ? 0.12 : 0) + Math.max(-0.35, Math.min(0.15, (pace - 1) * 0.9));
  const go = will - f.tired * 0.4 - (1 - f.hp / f.max) * 0.35 - Math.max(0, d - 2) * 0.018 > 0.3;
  if (on && !go) f.tire = ctx.tick + 90;                                    // lo dejó ir: recupera el aire antes de correr a otro
  return go;
}
const fast = (ctx, f) => f.run * (1 - f.tired * 0.35) * (ctx.tick < f.limp ? 0.6 : 1);
// Un lugar libre alrededor del otro: de los dos costados, a distintas alturas. El más cercano que no tenga dueño.
function freeSpot(ctx, f, p, t, q, L, claims) {
  const R = t.b + 0.26 + f.b, step = Math.max(0.3, f.b * 1.9), rows = Math.max(0, Math.floor(R / step)), on = claims.get(t) ?? []; let best = null, bd = Infinity;
  for (const side of [1, -1]) for (let r = -rows; r <= rows; r++) {
    const oy = r * step, ox = side * L * Math.sqrt(Math.max(0.2, 1 - (oy / (R + 0.35)) ** 2));
    if (on.some(o => o !== f && o.spot && Math.abs(o.spot[0] - ox) < (o.a + f.a) * 0.85 && Math.abs(o.spot[1] - oy) < Math.max(0.27, (o.b + f.b) * 0.9))) continue;
    if (!ctx.grid.passable(Math.floor(q.x + ox), Math.floor(q.y + oy))) continue;
    const dx = q.x + ox - p.x, dy = q.y + oy - p.y, d = Math.hypot(dx, dy) + (Math.sign(p.x - q.x) !== side ? t.a * 1.6 : 0); if (d < bd) { bd = d; best = [ox, oy]; }
  }
  if (best && !f.spot) { if (claims.has(t)) claims.get(t).push(f); else claims.set(t, [f]); }
  return best;
}
// Empieza el golpe. Cansado tarda más en volver a pegar.
function swing(ctx, f, job) {
  const { w, tick, rng } = ctx, after = f.arm === 'thrust' ? 6 : f.arm === 'chop' ? 7 : f.arm ? 4 : 3;
  f.land = tick + after; f.next = tick + Math.round(f.pace * (0.85 + rng() * 0.3) * (1 + f.tired * 0.8)); f.tired = Math.min(1, f.tired + 0.014);
  if (f.c) { f.c.hitAt = f.land; return; }
  const b = w.get(f.e, 'Brain');
  if (f.arm === 'fists') b.swing = tick; else if (f.arm) b.strike = tick;
  job.move = 'swat'; job.hitAt = f.land; job.next = f.next;
}
// Llega: si en el medio el otro se corrió, pega en el aire.
function lands(ctx, f, p, foes) {
  const { w, rng } = ctx, t = f.foe, out = []; if (t && !t.dead && near(f, p, t, at(w, t), t.a * 0.85 + f.reach + 0.14)) out.push(t);
  if (f.wide > 1) for (const o of ctx.loose[f.side].length ? [...foes, ...ctx.loose[f.side]] : foes) { if (out.length >= f.wide) break; if (o === t || o.dead) continue; const q = at(w, o); if ((q.x - p.x) * (p.face ?? 1) > -0.1 && near(f, p, o, q, o.a * 0.85 + f.reach + 0.2)) out.push(o); }
  for (const o of out) {
    const nimble = o.a < f.a * 0.5 ? 0.12 : 0; if (rng() > (f.arm ? 0.84 : 0.88) - nimble - f.tired * 0.15) continue;
    let dmg = f.hit * (0.65 + 0.7 * rng()) * (1 - f.tired * 0.3); dmg *= hide(f, o);
    strike(ctx, f, o, dmg, Math.min(0.75, Math.max(0, (f.a - o.a * 0.6) * 1.1) * Math.min(1, dmg / 20)));
  }
}
// Cuánto pasa el cuero: la piña casi nada contra uno enorme, los dientes según lo grande que sea el que muerde, y el arma casi todo.
const hide = (f, o) => { const own = f.kind === 'human' ? HANDS : f.max * 1.2; return o.max <= own ? 1 : (own / o.max) ** (f.arm === 'fists' ? 1.6 : f.arm || f.bow ? 0.4 : 1); };
function strike(ctx, f, o, dmg, push, far = false) {
  const { w, rng, tick, A } = ctx, p = at(w, f), q = at(w, o); if (!q || o.dead) return;
  const s = !o.c && w.get(o.e, 'Soldier');
  if (s) { dmg = guardHit(w, o.e, p, dmg, tick, rng) * (1 - defenseOf(s)); }
  A.hitAt = tick; if (hurt(ctx, o, dmg, f)) return;
  if (f.venom && !o.dead) { o.dose = Math.min(60, o.dose + f.venom); o.poisoner = f; }
  if (!o.c) { const b = w.get(o.e, 'Brain'); if (b) b.reel = tick; }
  const d = Math.hypot(q.x - p.x, q.y - p.y) || 1;
  if (push > 0.03) { o.kx += (q.x - p.x) / d * push * 0.42; o.ky += (q.y - p.y) / d * push * 0.3; if (push > 0.3) { o.land = -1; o.next = Math.max(o.next, tick + 12); burst(q.x, q.y + 0.2, 'dust', rng); } }
  if (o.flee) {                                                            // lo agarraron de atrás: renguea, y si no puede escapar capaz que se da vuelta y pelea
    o.limp = tick + 25;
    if (!far && fast(ctx, f) > fast(ctx, o) && rng() < 0.08 + o.bold * 0.35) { o.flee = false; o.foe = f; o.spot = null; o.stand = tick + 60; o.think = tick + 30; o.next = Math.max(o.next, tick + 6); }
    return;
  }
  if (!far && rng() < 0.12) floatText(q.x, q.y - 0.9, '¡Zas!');
  if (!o.foe || (o.spot == null && rng() < 0.5)) { o.foe = f; o.spot = null; o.think = tick + 20; }   // se da vuelta contra el que le pegó
}
function hurt(ctx, o, dmg, by) {
  const { w } = ctx; dmg *= times(luckOf(w, o.c ?? o.e), 0.55, 1.4);          // bendecido o maldito por quien juega
  const cause = !by ? 'pelea' : by.kind === 'human' ? 'pelea' : FOODWEB[by.kind]?.name?.toLowerCase() ?? 'pelea'; o.by = by ?? o.by;
  if (o.c) { o.c.vh = Math.max(0, o.c.vh - dmg / o.max); if (o.c.vh <= 0.001) { o.c.vh = 0; fall(ctx, o, cause); return true; } return false; }
  const h = w.get(o.e, 'Health'); if (!h) return true; h.hp -= dmg; h.cause = cause; if (h.hp <= 0) { fall(ctx, o); return true; } return false;
}
function fall(ctx, f, cause) {
  if (f.dead) return; f.dead = true; f.spot = f.foe = null;
  if (f.by && f.by.side !== f.side) f.by.downs++;
  if (f.c && !f.c.gone) die(f.c, cause ?? 'pelea');
}
// ---- cada uno con su coraje ---- Aguanta según su carácter, lo herido y cansado que está, y cómo les va a los suyos. El que tiene al lado a uno mucho más grande, más miedo.
function scared(ctx, f, foes) {
  const T = ctx.A.tally[f.side], lost = 1 - T.up / T.all, hurtBy = 1 - f.hp / f.max, p = at(ctx.w, f); let big = 0, by = 0;
  for (const t of foes) { const d = gap(p, at(ctx.w, t)); if (d < 4) { by++; if (t.max > f.max * 1.5 && t.hit > f.max * 0.15) big = Math.max(big, 1 - d / 5); } }
  return hurtBy * 0.75 + lost * 0.4 + f.tired * 0.12 + big * 0.22 + (T.all === 1 ? -0.1 : 0) - (by ? 0 : 0.25) > 0.38 + f.bold * 0.75 + ctx.rng() * 0.12;
}
// Nadie lo corre y ya tomó distancia: mira para atrás y puede que vuelva, según su coraje, lo entero que está, si quedan de los suyos peleando y si al otro se lo ve golpeado. Una sola vez.
function rally(ctx, f, p, foes) {
  if (f.backs || ctx.tick - f.ran < 40 || !foes.length || !inField(p.x, p.y, 0.85) || f.hp < f.max * 0.35) return false;
  let worn = 0; for (const t of foes) { if (t.after === f || gap(p, at(ctx.w, t)) < 5) return false; worn += 1 - t.hp / t.max; }
  const T = ctx.A.tally[f.side];
  return f.bold * 0.7 + f.hp / f.max * 0.35 + T.up / T.all * 0.4 + worn / foes.length * 0.45 - f.tired * 0.2 > 0.85 + ctx.rng() * 0.2;
}
function run(ctx, f, p) {
  const dx = p.x - FIELD.x, dy = p.y - FIELD.y, [hx, hy] = ctx.A.home[f.side]; f.wx = hx + dx * 0.02; f.wy = hy + dy * 0.03; f.after = null; f.dash = true;
  if (ctx.tick % 5 === f.luck % 5 || f.off === undefined) { f.off = null; let bd = 5; for (const o of ctx.A.list) if (o.side !== f.side && !o.dead && !o.gone && !o.flee) { const d = gap(p, at(ctx.w, o)); if (d < bd) { bd = d; f.off = o; } } }   // el que tiene más cerca: se abre para el otro lado
  if (f.off && !f.off.dead) { const q = at(ctx.w, f.off), d = gap(p, q) || 1, k = Math.max(0, 1 - d / 5) * 1.6; f.wx += (p.x - q.x) / d * k; f.wy += (p.y - q.y) / d * k * 0.5; }
  f.spot = f.foe = null; f.land = -1;
  if (!f.c) { const j = ctx.w.get(f.e, 'Brain').job; j.act = null; j.shot = null; }
  if (!inField(p.x, p.y, 0.97)) { f.gone = true; f.left = ctx.tick; }   // salió del campo: ya no pelea
}
// Cómo se lo ve: en guardia, con el arma lista o con los dientes a la vista.
function pose(ctx, f, job, close) {
  const { tick } = ctx;
  if (f.c) { const u = tick - (f.c.hitAt ?? -99), hit = u >= -4 && u < 5; f.c.spo = close || hit ? { st: 'me', hit } : null; f.c.s = f.c.k === 'caiman' ? 'trek' : 'walk'; f.c.ox = hit && !BODIED.has(f.c.k) ? (f.c.face ?? 1) * 0.16 : 0; return; }
  if (f.shot) return;
  job.act = !close || !f.arm ? null : f.arm === 'fists' ? 'guard' : f.arm === 'thrust' ? 'thrust' : 'slash';
}
const BODIED = new Set(['polar', 'jaguar', 'caiman']);                     // los que ya tienen su gesto de pelea (render/bodies.js, cold-bodies.js)
function rest(ctx, f) {                                                     // terminó: los que ganaron festejan
  f.wx = f.wy = 0; f.land = -1; f.spot = f.foe = f.after = null; if (f.shot) { f.shot = false; }
  if (f.c) { f.c.spo = null; f.c.ox = 0; return; }
  const b = ctx.w.get(f.e, 'Brain'); if (!b?.job) return; b.job.shot = null; const won = f.side === ctx.A.over.won && !f.gone && ctx.tick - ctx.A.over.at < 200; b.job.act = won && f.kind === 'gorilla' ? 'beat' : won && f.kind === 'human' && f.luck % 3 ? 'shake' : null;   // el gorila que gana se golpea el pecho
}
// ---- moverse ---- En campo abierto se va derecho. Nadie se encima: los que ya están pegando no se corren y los demás los rodean.
function settle(ctx, live) {
  const { w, grid, tick, A } = ctx, cells = new Map(), key = (x, y) => Math.floor(y) * grid.w + Math.floor(x);
  for (const f of live) { const p = at(w, f), k = key(p.x, p.y); f.px = p.x; f.py = p.y; const c = cells.get(k); if (c) c.push(f); else cells.set(k, [f]); }
  for (const f of live) {
    const p = at(w, f), m = f.c ? null : w.get(f.e, 'Mover');
    if (m) { m.lx = p.x; m.ly = p.y; }
    if (airborne(w, f)) { f.vx = f.vy = f.kx = f.ky = 0; continue; }
    const wl = Math.hypot(f.wx, f.wy), go = wl > 0.04; let sx = 0, sy = 0; const planted = tick - (f.busy ?? -9) < 3 && !go;
    const r = Math.ceil(f.a + 0.85), cx = Math.floor(f.px), cy = Math.floor(f.py);
    for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) for (const o of cells.get(y * grid.w + x) ?? []) {
      if (o === f) continue;
      const dx = f.px - o.px, dy = f.py - o.py, rx = f.a + o.a, ry = f.b + o.b + 0.05, d = Math.hypot(dx / rx, dy / ry); if (d >= 1) continue;
      const give = o.max / (o.max + f.max) * (planted ? 0.35 : 1), up = dy || (f.luck > o.luck ? 0.01 : -0.01), l = Math.hypot(dx, up * 2) || 1;   // se abre más hacia arriba o abajo, que es donde hay lugar
      sx += dx / l * (1 - d) * give; sy += up * 2 / l * (1 - d) * give;
    }
    const dash = f.dash; f.dash = false; if (dash) f.tired = Math.min(1, f.tired + (PUFF[f.kind] ?? 0.0012));
    const slow = (1 - f.tired * 0.35) * (tick < f.limp ? 0.6 : 1), hurry = f.walk || (A.over && !f.flee) ? 0.45 : wl < 0.5 && !f.flee ? 0.6 : 1, v = f.run * slow * hurry; f.walk = false;
    const tx = go ? f.wx / wl * Math.min(v, wl) : 0, ty = go ? f.wy / wl * Math.min(v, wl) : 0;
    f.vx += (tx - f.vx) * 0.45; f.vy += (ty - f.vy) * 0.45;
    let nx = f.vx + f.kx + sx * 0.12, ny = f.vy + f.ky + sy * 0.12; f.kx *= 0.62; f.ky *= 0.62;
    const free = (x, y) => grid.passable(Math.floor(x), Math.floor(y)), stuck = !free(p.x, p.y);
    if (!stuck && !free(p.x + nx, p.y + ny)) { if (free(p.x + nx, p.y)) ny = 0; else if (free(p.x, p.y + ny)) nx = 0; else nx = ny = 0; }
    p.x = Math.max(1, Math.min(grid.w - 1, p.x + nx)); p.y = Math.max(1, Math.min(grid.h - 1, p.y + ny));
    if (go && wl > 0.12 && Math.abs(f.wx) > 0.05 && !f.keep) p.face = f.wx > 0 ? 1 : -1;
    if (m) { const far = go && Math.hypot(f.vx, f.vy) > 0.012; m.run = far && hurry === 1; m.vx = f.vx; m.vy = f.vy; if (far) m.path = [[Math.floor(p.x + f.wx / wl * 2.5), Math.floor(p.y + f.wy / wl * 2.5)]]; else if (m.path.length) m.path = []; }   // el camino es solo para el dibujo: hacia dónde va
    if (!go && f.tired > 0) f.tired = Math.max(0, f.tired - (planted ? 0.0004 : 0.0012));
  }
}
// ---- el tanteador ----
function score(ctx) {
  const { w, A, tick } = ctx; if (A.over && tick - A.over.at > 200) return;
  A.tally.forEach((T, s) => { T.up = T.fled = T.loose = 0; T.hp = 0; for (const f of A.list) if (f.side === s && !f.dead) { if (f.gone || f.flee) { T.fled++; if (!f.gone) T.loose++; } else { T.up++; T.hp += Math.max(0, f.hp ?? f.max) / f.max; } } T.hp /= T.all || 1; });
  if (A.over) return;
  const up = A.tally.flatMap((T, s) => T.up ? [s] : []); if (up.length > 1 && tick - A.hitAt < REST) return;
  if (up.length === 1) {                                                   // quedan los que se escapan: sigue mientras los corran o estén cerca
    const near = A.list.filter(f => f.side === up[0] && !f.dead && !f.gone && !f.flee), ran = A.list.filter(f => f.side !== up[0] && f.flee && !f.dead && !f.gone);
    if (ran.length && tick - A.hitAt < REST && (tick - A.chaseAt < CALM || ran.some(o => near.some(f => gap(at(w, f), at(w, o)) < AWAY)))) return;
  }
  const best = A.list.reduce((m, f) => (f.downs > (m?.downs ?? 0) ? f : m), null);
  A.over = { at: tick, won: up.length === 1 ? up[0] : -1, took: tick - A.from, best };
}
export const fighterOf = (grid, e, c) => grid.arena?.list.find(f => (c ? f.c === c : f.e === e && !f.c)) ?? null;
