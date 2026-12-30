// La mosca, la lluvia y el agua. Nada le prohíbe el agua: la evita ella, y si cae le pasa lo que le pasa a una de verdad.
// · Su mente (shelter, seek): siente venir la lluvia y se va a esconder abajo de un árbol, una mata o el pasto. La nerviosa sale
//   enseguida; la valiente se demora y se arriesga. Elige dónde apoyarse mirando qué está seco y lejos de donde ya la pasó mal.
// · La lluvia (rainHit): una gota pesa muchísimo más que ella. En el aire no la mata, pero la empuja para abajo varios cuerpos: sobre
//   la tierra se recupera; volando bajo sobre el agua, termina en el agua (así se ahogan los mosquitos: Dickerson y Hu, 2012).
// · En el agua (floatStep): las alas mojadas se le pegan a la superficie y no puede despegar. Patalea y avanza de a poquito (como las
//   abejas: Roh y Gharib, 2019). Si la orilla está cerca, sale, se seca las alas y se acuerda del susto; si no, se cansa y se ahoga.
// · Las onditas que hace al patalear las sienten los peces con el costado del cuerpo (pond-life.js) y suben a comérsela.
//   El cuerpo de la ahogada (grid.drift) queda flotando un rato: también lo come un pez, o se hunde.
// · A los demás insectos les pasa lo mismo, cada uno con su cuerpo (SOAKS). La abeja mojada usa las alas de remo y aguanta unos minutos; la
//   mariposa, con las alas enormes pegadas, casi no avanza; el saltamontes y el grillo nadan a las patadas y el escarabajo flota en su caparazón.
//   Quien sale se queda secándose un rato, sin poder volar ni saltar. Las hormigas y termitas (que van a pie) rodean el agua: dry-steps.js. Las arañas, en spiders.js.
import { gnat } from './being.js';
import { remember, dangerAt } from '../ai/mind.js';
import { mindOfC, die } from './critter-mind.js';
import { tileAt } from './anywhere.js';
import { waterOn as wetAt } from './dry-steps.js';                       // también la que desborda entre dos lagos y la que deja la gran ola
import { burst } from '../core/fx.js';
import { hooks } from './mad.js';
import { TICKS_PER_DAY } from '../core/time.js';

// tires: ticks que aguanta pataleando; kick: casillas por tick, mojado; sees: hasta dónde busca la orilla; hit y drop: chance por tick de que una
// gota le pegue de lleno en vuelo, y cuánto lo baja (los pesados casi ni la sienten); food: lo que llena al pez; lie: cómo queda mientras se seca
export const SOAKS = {
  fly: { tires: 170, kick: 0.009, sees: 3, food: 0.05 },
  mosquito: { tires: 200, kick: 0.007, sees: 3, food: 0.03 },
  bee: { tires: 280, kick: 0.012, sees: 5, hit: 0.05, drop: 0.25, food: 0.07 },
  butterfly: { tires: 190, kick: 0.006, sees: 4, hit: 0.08, drop: 0.3, food: 0.08, lie: 'sit' },
  dragonfly: { tires: 230, kick: 0.009, sees: 5, hit: 0.03, drop: 0.2, food: 0.12, lie: 'rest' },
  beetle: { tires: 700, kick: 0.01, sees: 7, hit: 0.02, drop: 0.15, food: 0.12, lie: 'rest' },
  torito: { tires: 700, kick: 0.01, sees: 7, hit: 0.01, drop: 0.1, food: 0.2, lie: 'still' },
  hopper: { tires: 700, kick: 0.012, sees: 7, food: 0.15, lie: 'sit' },
  cricket: { tires: 700, kick: 0.012, sees: 7, food: 0.12, lie: 'sit' },
  caterpillar: { tires: 420, kick: 0.006, sees: 5, food: 0.14, lie: 'crawl' },
  ant: { tires: 1100, kick: 0.012, sees: 9, food: 0.03, lie: 'lost' },     // rema con las patas; al salir vuelve a su hormiguero
  termite: { tires: 4 * TICKS_PER_DAY / 5, kick: 0.0015, sees: 3, food: 0.05, lie: 'lost', still: true },   // no nada: cierra los agujeritos por donde respira y aguanta quieta casi un día
};
export const inWater = b => b.s === 'float' && !!SOAKS[b.k];
const SINKS = 500;                                                      // ticks que flota el cuerpo
const HIT = 0.12;                                                       // chance por tick de que una gota le pegue de lleno
export const overWater = (grid, b) => wetAt(grid, tileAt(grid, b.x, b.y));
const dry = (grid, x, y) => grid.inside(x, y) && !wetAt(grid, y * grid.w + x) && (grid.terrainPassable?.(x, y) ?? true) && !((grid.lava?.[y * grid.w + x] ?? 0) > 0);

// El lugar seco donde se quiere esconder, cerca de (x, y). null si no ve ninguno.
export function shelter(grid, b, x, y, tick, rng, r = 6) {
  const X = Math.floor(x), Y = Math.floor(y); let best = null, bs = 1e9;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const d = Math.hypot(dx, dy); if (d > r + 0.5 || !dry(grid, X + dx, Y + dy)) continue;
    const i = (Y + dy) * grid.w + X + dx, cover = grid.tree?.[i] || grid.bush?.[i] ? 1.6 : Math.min(1, grid.grass?.[i] ?? 0) * 0.8;   // abajo de las hojas no le pegan las gotas
    const s = d - cover + (b.mem?.danger ? dangerAt(b, X + dx, Y + dy, tick) * 2 : 0) + rng() * 0.6;
    if (s < bs) { bs = s; best = [X + dx + 0.2 + rng() * 0.6, Y + dy + 0.3 + rng() * 0.5]; }
  }
  return best;
}
// ¿Ya decidió esconderse? Desde que siente la lluvia, la valiente e inquieta tarda más que la nerviosa.
export function takesCover(b, tick) {
  if (b.rainAt == null) b.rainAt = tick;
  const m = mindOfC(b);
  return tick - b.rainAt >= Math.max(0, m.bold * 25 + m.active * 10 - m.nervous * 25);
}
// Quieta y a resguardo: vuela alto hasta su reparo y recién ahí baja. true si ya está posada.
export function settle(grid, b, tick, rng, near, move) {
  const i = b.perch && tileAt(grid, b.perch[0], b.perch[1]);
  if (!b.perch || wetAt(grid, i)) {                                       // todavía no eligió, o el agua subió hasta ahí
    if ((b.seekAt ?? 0) > tick) { b.z = Math.max(b.z, 0.3); return false; }
    b.seekAt = tick + 15;
    b.perch = (near && shelter(grid, b, near[0], near[1], tick, rng, 4)) ?? shelter(grid, b, b.x, b.y, tick, rng) ?? shelter(grid, b, b.x, b.y, tick, rng, 14);
    if (!b.perch) { b.z = Math.max(b.z, 0.3); return false; }            // agua por todos lados: sigue en el aire mientras pueda
  }
  const [x, y] = b.perch, there = Math.hypot(x - b.x, y - b.y) < 0.15;
  move(b, x, y, there ? 0.02 : 0.45, there ? 0.05 : 0.11);
  b.s = there && b.z < 0.05 ? 'rest' : 'buzz';
  return b.s === 'rest';
}
// Una gota le pega en vuelo: la tira para abajo.
export function rainHit(b, rng) {
  if (b.z > 0.08 && rng() < HIT) b.z = Math.max(0, b.z - 0.3 - rng() * 0.5);
}
// Los que no pueden estar en el agua aunque su casilla se haya mojado: adentro del panal, bajo tierra, en el capullo, saliendo de su piel vieja, o de
// a dos poniendo huevos sobre el agua (la libélula, que para eso vuela). El enjambre va todo junto, alrededor de su reina.
const apart = b => b.s === 'wing' || b.sw || b.s === 'in' || b.s === 'pupa' || b.s === 'under' || b.s === 'wait' || b.s === 'nest' || (b.k === 'dragonfly' && (b.s === 'dry' || !!b.mate || b.s === 'wheel'));
// Cada tick, después de su paso: la lluvia lo baja si vuela sobre el agua, y si la toca, se moja. limp: rendido o duro de frío, ya no se sostiene.
export function soak(grid, b, rain, rng, limp = false) {
  const K = SOAKS[b.k]; if (!K || gnat(b) || b.gone || b.s === 'float' || (!limp && b.z > 0.03 && !(rain && K.hit)) || !overWater(grid, b) || apart(b)) return false;
  if (rain && K.hit && b.z > 0.08 && rng() < K.hit) b.z = Math.max(0, b.z - K.drop * (0.5 + rng()));
  if (limp && b.z > 0) b.z = Math.max(0, b.z - 0.006);
  return fallIn(grid, b);
}
// Salió del agua: quieto hasta secarse. true mientras le dura; después sigue su vida desde ahí, como cuando lo suelta una mano (powers.js).
export function dries(grid, b, tick) {
  if (b.drying == null) return false;
  b.z = b.k === 'butterfly' ? 0.12 : 0.02;
  if (overWater(grid, b)) { b.drying = undefined; b.z = 0; return fallIn(grid, b); }   // el agua subió hasta ahí
  if (tick < b.drying) return true;
  b.drying = undefined; hooks.landed?.(grid, b, tick);
  return false;
}
// Tocó el agua: se moja y queda pegada.
export function fallIn(grid, b) {
  if (b.z > 0.03 || b.s === 'float' || !overWater(grid, b)) return false;
  if (!gnat(b)) { b.out = 0; b.f = -1; b.prey = b.foe = null; b.load = 0; }
  if (b.k === 'ant') { b.sc = null; b.carry = b.grub = false; b.via = null; b.shoreAt = undefined; }
  if (b.k === 'termite') { b.carry = null; b.pellet = false; b.path = []; b.site = null; b.digging = false; b.shoreAt = undefined; }
  b.s = 'float'; b.z = 0; b.wt = 0; b.perch = b.bank = null; b.tired = false; b.L = grid.lakeId?.[tileAt(grid, b.x, b.y)] ?? -1;
  burst(b.x, b.y, 'splash');
  return true;
}
// Un tick en el agua.
export function floatStep(grid, b, tick, rng) {
  const i = tileAt(grid, b.x, b.y), K = SOAKS[b.k];
  if (i >= 0 && !wetAt(grid, i)) {                                       // llegó a la orilla (o el agua bajó): se seca las alas y no se olvida
    remember(b, 'danger', b.x, b.y, tick, 0.8, 'agua');
    b.z = 0.02; b.wt = null; b.bank = null; const until = tick + 90 + Math.floor(rng() * 60);
    if (gnat(b)) { b.s = 'rest'; b.dryAt = until; } else { b.s = K.lie ?? 'back'; b.drying = until; }
    return;
  }
  b.L = grid.lakeId?.[i] ?? -1; b.z = 0;
  const left = 1 - (b.wt ?? 0) / K.tires;
  if (left <= 0) {
    die(b, 'ahogada');
    (grid.drift ??= []).push({ k: b.k, c: b.c, sex: b.sex, young: b.young, dead: true, x: b.x, y: b.y, L: b.L, ph: b.ph, face: b.face ?? 1, until: tick + SINKS });
    return;
  }
  b.wt = (b.wt ?? 0) + 1;
  if (K.still) { const a = tick * 0.004 + (b.ph ?? 0); b.x += Math.cos(a) * K.kick; b.y += Math.sin(a) * K.kick * 0.5; return; }   // flota sin moverse: apenas la corre el agua
  if (b.wt % 40 === 1) b.bank = shelter(grid, b, b.x, b.y, tick, rng, K.sees);   // busca dónde está la orilla
  const a = b.bank ? Math.atan2(b.bank[1] - b.y, b.bank[0] - b.x) + (rng() - 0.5) * 1.2 : tick * 0.05 + (b.ph ?? 0), v = K.kick * (0.35 + left * 0.65);
  b.x += Math.cos(a) * v; b.y += Math.sin(a) * v; b.face = Math.cos(a) >= 0 ? 1 : -1;
}
// Los cuerpos que flotan: se hunden, se los comen o el agua se fue.
export function driftStep(grid, tick) {
  if (grid.drift?.length) grid.drift = grid.drift.filter(d => !d.gone && tick < d.until && overWater(grid, d));
}
// Los bichos que flotan en cada lago, para los peces.
export function afloat(grid) {
  const by = new Map(), put = b => { const l = by.get(b.L); if (l) l.push(b); else by.set(b.L, [b]); };
  for (const b of grid.bugs ?? []) if (inWater(b) && !b.gone) put(b);
  for (const d of grid.drift ?? []) if (!d.gone) put(d);
  return by;
}
