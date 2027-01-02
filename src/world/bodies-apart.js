// Dos cuerpos no ocupan el mismo lugar (los grandes, keepApart; las criaturas chicas y los peces, smallApart): el que camina se abre del que está parado, y dos que se quedaron encimados se corren
// un paso cada uno. Cada cuerpo es una elipse apoyada en el suelo: larga hacia los costados (se los ve de perfil) y angosta
// hacia el fondo, porque el que está atrás de otro se ve bien.
// · No se separan los que se buscan: el que caza, pelea, amamanta, ordeña, cura o juega con el otro (lo nombra en su trabajo).
// · El que está comiendo, sentado o plantado defendiendo su comida (ai/spoils.js) no se mueve de su lugar; se corre el otro.
// · Un quieto nunca sale de su casilla (sus trabajos cuentan con eso), y nadie empuja a nadie al agua ni contra un cerco.
// · Es un empujón más corto que un paso: nadie queda trabado. Los dormidos no se mueven: los acomoda el dibujo (render/spread.js).
import { SPECIES } from '../data/species.js';
import { isSnake } from '../data/snake-kinds.js?v=948';
import { lifeStage } from '../entities/spawn.js';
import { Cells } from '../core/cells.js';
import { refersTo } from './being.js';
import { openWay } from './height.js';
import { FEET, freeAt, walker } from './solid.js';
import { shutBetween } from './gate-swing.js?v=948';

// La mitad del largo del cuerpo, en casillas (medido en los dibujos).
const LONG = { socavon: 0.7, encono: 0.68, raigon: 0.66, amasijo: 0.72, engendro: 0.62, lobizon: 0.4, aracne: 0.62, sobek: 2.4, atomo: 2, bigfoot: 0.38, coloso: 1.8, lion: 0.5, gorilla: 0.42, dog: 0.33, cat: 0.2, meerkat: 0.13, ratel: 0.22, otter: 0.21, aardvark: 0.32, elephant: 0.95, cow: 0.48, bear: 0.5, deer: 0.42, moose: 0.56, unicorn: 0.5, wolf: 0.4, boar: 0.36, pig: 0.36, cerdoli: 0.36, sheep: 0.32, goat: 0.3, fox: 0.28, snake: 0.19, viper: 0.15, cobra: 0.26, boa: 0.4, human: 0.25, chicken: 0.16, rabbit: 0.17, mouse: 0.08 };
const SMALL = { camazotz: 0.6, dragon: 0.8, polar: 0.46, seal: 0.31, leopard: 0.68, seaotter: 0.24, axolotl: 0.11, octopus: 0.16, penguin: 0.14, sloth: 0.16, parrot: 0.12, toucan: 0.1, jaguar: 0.48, anteater: 0.4, caiman: 0.66, turtle: 0.28, tortoise: 0.17, duck: 0.18, heron: 0.16, monkey: 0.15, scorpion: 0.07, chameleon: 0.09, lizard: 0.06, fairy: 0.08, squirrel: 0.08, hedgehog: 0.09, mole: 0.08, crab: 0.12, frog: 0.08, vulture: 0.18, eagle: 0.18 };
export const halfLong = (w, e) => { const id = w.get(e, 'Species').id; return (LONG[id] ?? 0.32 * (SPECIES[id]?.scale ?? 1)) * (w.has(e, 'Age') && lifeStage(w, e) === 'young' ? 0.65 : 1); };
// Lo mismo para cualquiera, también las criaturas chicas (que no son un número).
export const halfOf = (w, x) => typeof x === 'number' ? (w.has(x, 'Species') ? halfLong(w, x) : 0.25) : (SMALL[x.k] ?? 0.2) * (x.young ? 0.6 : 1);
export const deep = long => 0.07 + long * 0.22;

const names = (job, o) => { if (job) for (const k in job) if (job[k] === o) return true; return false; };

const toBody = (job, o) => { if (job) for (const k in job) { const v = job[k]; if (v === o || (v && typeof v === 'object' && (v.e === o || v.body === o || v.id === o))) return true; } return false; };

// Una serpiente quieta en el suelo se confunde con él: a veces el que camina no la ve y le pone la pata encima (v775; ai/trodden.js). Cada uno la ve o no la ve, y no cambia
// de idea a cada paso. Cuántas veces pasa (2 de cada 5) lo pusimos nosotros. Otra serpiente la nota siempre.
const UNSEEN = 0.4;
const unseen = (a, s, tick) => { const n = Math.sin(a * 12.9898 + s * 78.233 + Math.floor(tick / 600) * 37.719) * 43758.5453; return n - Math.floor(n) < UNSEEN; };

const CELLS = new Cells();
export function keepApart(w, grid, tick) {
  if (!grid.tree) return;                                                 // (los barcos usan otra grilla)
  const cells = CELLS, all = []; cells.clear(grid.w * grid.h);
  const put = b => cells.add(Math.floor(b.y) * grid.w + Math.floor(b.x), b);
  for (const e of w.query('Mover', 'Position', 'Species')) {
    if (w.has(e, 'Carcass') || !w.has(e, 'Health')) continue;
    const br = w.get(e, 'Brain'), job = br?.job;
    if (br?.inDen || br?.inside || job?.leap || job?.pz || w.get(e, 'Mover').aloft) continue;
    const p = w.get(e, 'Position'), m = w.get(e, 'Mover'), a = halfLong(w, e), go = m.path.length > 0;
    const b = { e, p, m, job, x: p.x, y: p.y, a, b: deep(a), go, under: !!br?.buried, flat: !go && !!(br?.asleep || br?.resting) && br.perched == null && isSnake(w.get(e, 'Species').id), fixed: !!br?.buried || !!(m.out || m.swim) || br?.asleep || job?.type === 'Contest' || job?.near || job?.seat || job?.seatAt != null || (go && m.path.length === 1 && !!m.path.spot) || tick < (m.freeTill ?? 0) };
    put(b); all.push(b);
  }
  for (const e of w.query('Carcass', 'Position', 'Species')) {              // un cuerpo muerto tampoco se pisa: se lo rodea, salvo quien va a él (a comer, a despedirse, a llevárselo)
    if (w.get(e, 'Carcass').pull) continue;
    const p = w.get(e, 'Position'), a = halfLong(w, e); if (a >= 0.25) put({ e, dead: true, x: p.x, y: p.y, a: a * 0.85, b: deep(a), fixed: true });
  }
  for (const c of grid.critters ?? []) if (walker(c) && SMALL[c.k]) {      // las criaturas chicas andan con su propio código: acá cuentan como algo que se rodea
    const a = SMALL[c.k] * (c.young ? 0.6 : 1); put({ e: null, x: c.x, y: c.y - FEET, a, b: deep(a), fixed: true });
  }
  for (const A of all) {
    if (A.fixed) continue;
    const { p, m } = A, cx = Math.floor(p.x), cy = Math.floor(p.y);
    const near = A.go ? 1.3 : 1;                                           // el que camina lo ve venir y se abre antes
    const home = A.go && m.path.length === 1 && m.path[0][0] === cx && m.path[0][1] === cy;   // ya está en la casilla a la que iba
    let sx = 0, sy = 0, stop = false;
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) { const cell = cells.get((cy + oy) * grid.w + cx + ox); if (cell) for (const B of cell) {
      if (B === A || (!A.go && B.go)) continue;                            // el que está parado no se corre del que pasa
      if (B.under && !isSnake(w.get(A.e, 'Species').id)) continue;         // la víbora bajo la arena no se ve: nadie se abre, y a veces la pisan (ai/trodden.js)
      if (B.flat && A.go && !names(A.job, B.e) && !isSnake(w.get(A.e, 'Species').id) && unseen(A.e, B.e, tick)) continue;
      const rx = A.a + B.a, ry = A.b + B.b, dx = A.x - B.x, dy = A.y - B.y, d = Math.hypot(dx / rx, dy / ry);
      if (B.dead && (!A.go || home || d >= near || toBody(A.job, B.e))) continue;
      if (d >= near || (B.e != null && (names(A.job, B.e) || names(B.job, A.e)))) continue;
      if (home) { if (!B.go && d < 0.9) stop = true; continue; }
      const side = dx || (B.e == null || A.e > B.e ? 1e-3 : -1e-3);
      if (A.go) {                                                         // caminando: se abre por adelante o por atrás, sin frenar
        const up = Math.abs(dy) > 0.02 ? Math.sign(dy) : (A.e & 1 ? 1 : -1);
        sx += Math.sign(side) * (near - d) * 0.35; sy += up * (near - d);
      } else { sx += Math.sign(side) * (near - d); sy += Math.sign(dy) * (near - d) * 0.3; }   // parado: se corre de costado
    } }
    if (stop) { m.path.length = 0; m.vx *= 0.3; m.vy *= 0.3; continue; }     // su lugar justo está ocupado: se queda al lado
    const l = Math.hypot(sx, sy);
    if (l < 0.01) continue;
    const v = A.go ? Math.min(1, l * 2.5) * Math.hypot(m.vx ?? 0, m.vy ?? 0) * 0.75 : Math.min(1, l * 5) * 0.025;
    let x = p.x + sx / l * v, y = p.y + sy / l * v;
    if (!A.go) { x = Math.max(cx + 0.04, Math.min(cx + 0.96, x)); y = Math.max(cy + 0.04, Math.min(cy + 0.96, y)); }
    const gates = m.gates ?? !!SPECIES[w.get(A.e, 'Species').id].opensGates;
    if (Math.floor(x) !== cx || Math.floor(y) !== cy) { if (grid.cost(Math.floor(x), Math.floor(y), gates) === Infinity) continue; }
    if (gates && shutBetween(grid, p.x, p.y, x, y)) continue;               // ni a través de una puerta cerrada
    if (!freeAt(grid, w, x, y + FEET, 0.1) && freeAt(grid, w, p.x, p.y + FEET, 0.1)) continue;   // ni adentro de un tronco
    if (!openWay(grid, p.x, p.y + FEET, x, y + FEET)) continue;             // ni por encima de un filo
    p.x = x; p.y = y;
  }
}

// ---- las criaturas chicas y los peces ----
// Cada una anda con su propio código, así que acá solo se corrige el paso: la que se mueve se abre de la que tiene al lado, menos de lo que
// avanzó, y nadie cambia de rumbo ni deja de llegar. Las quietas que descansan en grupo se acomodan de a poco (settle); a las demás las acomoda el dibujo (render/spread.js).
// Los peces nadan como nadaban: apenas se corren un poquito a lo alto cuando uno pasaría por el medio del otro.
const FLAT = { pfish: 0.17, shark: 0.6 }, HIDDEN = new Set(['hole', 'hib', 'den', 'under', 'deep', 'dig', 'brood']);
const CLOSE = new Set(['belly', 'nurse', 'pup', 'court', 'mate', 'ride', 'chase', 'hunt', 'eat', 'pull', 'poke', 'nest', 'sit', 'jump', 'flop', 'ford', 'flee', 'fight', 'duel', 'spawn', 'birth', 'climb', 'tree', 'roost', 'dive', 'dry']);   // lo que se hace pegado a otro, o apurado
// Si uno nombra al otro (su cría, su rival, su presa…), van juntos.
const tied = (A, B) => A.c.mom === B.c ? !!A.c.nurse : refersTo(A.c, B.c);
// Quién está en cada casilla: la primera de la fila en heads, y cada una sabe cuál le sigue (next). Se usa siempre la misma lista y se limpia al terminar.
let heads = [], ends = [];
// Los que descansan en grupo (focas en la playa, pingüinos, patos, cocodrilos al sol) se echan uno al lado del otro: si quedaron uno sobre otro, cada uno se va
// acomodando de a poquito hasta tocarse apenas. Despiertos lo hacen más rápido; dormidos, apenas se corren. Nunca salen de su terreno.
const LIES = Object.fromEntries(Object.entries({ seal: 'rest back pup stand', leopard: 'rest back pup stand', penguin: 'stand sleep', duck: 'idle rest sleep dabble', hedgehog: 'still sleep', caiman: 'bask float rest', seaotter: 'float sleep groom crack', tortoise: 'rest bask eat', polar: 'rest sleep' }).map(([k, v]) => [k, new Set(v.split(' '))]));
const LAZY = new Set(['sleep', 'rest']); let turnNo = 0;
function settle(grid, A) {
  const W = grid.w, c = A.c, cx = Math.floor(A.x), cy = Math.floor(A.y); let sx = 0, sy = 0;
  for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) for (let B = heads[(cy + oy) * W + cx + ox]; B; B = B.next) {
    if (B === A || B.v > 1e-4 || B.c.mom === c || c.mom === B.c) continue;   // el que pasa caminando se abre solo; la cría, pegada a la madre
    const dx = A.x - B.x, dy = A.y - B.y, d = Math.hypot(dx / (A.a + B.a), dy / (A.b + B.b)); if (d >= 0.95 || tied(A, B) || tied(B, A)) continue;
    const f = (c.ph ?? 0) > (B.c.ph ?? 0) ? 1 : -1; sx += (Math.abs(dx) > 0.01 ? Math.sign(dx) : f) * (1 - d); sy += (Math.abs(dy) > 0.01 ? Math.sign(dy) : f) * (1 - d) * 0.35;
  }
  const l = Math.hypot(sx, sy); if (l < 0.02) return;
  const v = LAZY.has(c.s) ? 0.008 : 0.02, x = c.x + sx / l * v, y = c.y + sy / l * v, i = cy * W + cx, X = Math.floor(x), Y = Math.floor(y), j = Y * W + X;
  if (i !== j && (!grid.inside(X, Y) || grid.lakeWet?.[i] !== grid.lakeWet?.[j] || grid.lakeId?.[i] !== grid.lakeId?.[j] || grid.passable(X, Y, false) !== grid.passable(cx, cy, false) || !openWay(grid, c.x, c.y, x, y))) return;
  if (grid.lakeWet?.[i] !== 1 && walker(c) && !freeAt(grid, grid._w, x, y, 0.05) && freeAt(grid, grid._w, c.x, c.y, 0.05)) return;
  c.x = x; c.y = y; const q = c._was; q[0] = x; q[1] = y;
}
export function smallApart(grid, list) {
  const all = [], W = grid.w, N = W * grid.h; if (heads.length !== N) { heads = new Array(N).fill(null); ends = new Array(N).fill(null); }
  for (const c of list) {
    const fish = c.k === 'pfish', a0 = FLAT[c.k] ?? SMALL[c.k];
    if (!a0 || c.gone || c.away || c.aloft || c.deep || (c.z ?? 0) > 0.12 || c.em || c.egg || HIDDEN.has(c.s) || c.cam || c.cp != null) continue;
    const a = a0 * (fish ? c.sz ?? 1 : c.young ? 0.6 : 1), l = c._was, b = { c, a, b: fish ? a * 0.5 : deep(a), x: c.x, y: c.y, v: l ? Math.hypot(c.x - l[0], c.y - l[1]) : 0, at: -1, next: null };
    if (l) { l[0] = c.x; l[1] = c.y; } else c._was = [c.x, c.y];
    all.push(b); const k = Math.floor(c.y) * W + Math.floor(c.x);
    if (k >= 0 && k < N) { b.at = k; if (heads[k]) ends[k].next = b; else heads[k] = b; ends[k] = b; }
  }
  if (++turnNo % 4 === 0) for (const A of all) if (A.v < 1e-4 && LIES[A.c.k]?.has(A.c.s) && !A.c.nurse) settle(grid, A);
  for (const A of all) {
    if (A.v < 1e-4 || A.v > 0.3 || CLOSE.has(A.c.s)) continue;
    const cx = Math.floor(A.x), cy = Math.floor(A.y); let sx = 0, sy = 0;
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) { for (let B = heads[(cy + oy) * W + cx + ox]; B; B = B.next) {
      if (B === A) continue;
      const rx = A.a + B.a, ry = A.b + B.b, dx = A.x - B.x, dy = A.y - B.y;
      if (Math.abs(dx) > rx || Math.abs(dy) > ry || (B.v > 1e-4 && CLOSE.has(B.c.s))) continue;
      const d = Math.hypot(dx / rx, dy / ry);
      if (d >= 1 || tied(A, B) || tied(B, A)) continue;
      const up = Math.abs(dy) > 0.01 ? Math.sign(dy) : (A.c.ph ?? 0) > (B.c.ph ?? 0) ? 1 : -1;
      sx += Math.sign(dx) * (1 - d) * 0.3; sy += up * (1 - d);
    } }
    const l = Math.hypot(sx, sy); if (l < 0.02) continue;
    const v = Math.min(1, l * 2.5) * A.v * 0.6, c = A.c, x = c.x + sx / l * v, y = c.y + sy / l * v, i = cy * W + cx, j = Math.floor(y) * W + Math.floor(x);
    if (i !== j && (!grid.inside(Math.floor(x), Math.floor(y)) || grid.lakeWet?.[i] !== grid.lakeWet?.[j] || grid.lakeId?.[i] !== grid.lakeId?.[j] || grid.passable(Math.floor(x), Math.floor(y), false) !== grid.passable(cx, cy, false))) continue;   // ni a la orilla ni al agua
    if (grid.lakeWet?.[i] !== 1 && walker(c) && !freeAt(grid, grid._w, x, y, 0.05)) continue;   // ni adentro de un tronco
    c.x = x; c.y = y; const q = c._was; q[0] = x; q[1] = y;
  }
  for (const b of all) if (b.at >= 0) heads[b.at] = ends[b.at] = null;
}
