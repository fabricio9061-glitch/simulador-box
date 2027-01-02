// La Balanza: la mitad de todos los que viven, elegidos al azar, se hace luz. La usa quien juega, en la pestaña Divinidad.
// La mitad es de cada especie por separado (las personas también, sin mirar reino ni oficio); si son impares, queda uno más de
// los que siguen, y del que está solo no se lleva a nadie. Entran los que no se ven: abejas y hormigas adentro del nido, osos en
// su cueva, aves que se fueron al sur. Los huevos no cuentan: todavía no nacieron.
// Se eligen todos al tocar, y la onda (grid.balance) los va alcanzando desde ese punto: { x, y, r, lr, v, end, list, at, dust }.
// No dejan cuerpo (causa «balanza»: systems/death.js y remains.js). Lo demás es una muerte como cualquiera: hay duelo, camas
// libres y reyes que heredan. grid.balance no se guarda: mientras dura no hay guardado automático, y guardar a mano la termina.
// El dibujo está en render/powers.js y el sonido en audio/life.js.
import { SPECIES } from '../data/species.js';
import { lifeStage } from '../entities/spawn.js';
import { die } from './critter-mind.js';
import { kill } from './colony-members.js';

const CAUSE = 'balanza', SECONDS = 5, TICKS = 10;                        // lo que tarda la onda en cruzar el mapa, a cualquier velocidad
const NOT_ALIVE = new Set(['ring', 'stranded', 'fish']);                // ondas del agua y peces de adorno de partidas viejas
const BUGS = new Set(['bee', 'ant', 'termite', 'fly', 'mosquito', 'butterfly', 'hopper', 'cricket', 'caterpillar', 'maggot', 'wriggler', 'beetle', 'spider', 'dragonfly', 'nymph', 'isoca', 'torito', 'worm']);
const SIZE = { camazotz: 1.8, dragon: 2.6, orca: 2.2, polar: 1.3, seal: 0.9, leopard: 1.3, seaotter: 0.6, kraken: 3, axolotl: 0.12, octopus: 0.4, urchin: 0.2, coral: 0.5, clam: 0.18, penguin: 0.45, whale: 3.2, shark: 1.5, caiman: 1.3, jaguar: 1, anteater: 0.9, turtle: 0.8, monkey: 0.6, fairy: 0.3, squirrel: 0.3, heron: 0.7, parrot: 0.5, toucan: 0.45, sloth: 0.6, eagle: 0.6, vulture: 0.6, duck: 0.45, owl: 0.45, tortoise: 0.45, pfish: 0.4, krill: 0.12, tadpole: 0.12 };

// Todos los que viven, por especie: [{ k, x, y, d, e | c | b, home }].
function everyone(w, grid) {
  const by = new Map(), add = (key, o) => { const l = by.get(key); l ? l.push(o) : by.set(key, [o]); };
  for (const e of w.query('Health', 'Position', 'Species')) if (w.get(e, 'Health').hp > 0) { const k = w.get(e, 'Species').id, p = w.get(e, 'Position'); add(k, { k, e, x: p.x, y: p.y }); }
  for (const c of grid.critters ?? []) if (!c.gone && !NOT_ALIVE.has(c.k) && c.s !== 'egg') add(c.k + (c.k === 'pfish' ? c.sp ?? 0 : ''), { k: c.k, c, x: c.x, y: c.y });
  for (const b of grid.bugs ?? []) if (!b.gone) add(b.k, { k: b.k, b, x: b.x, y: b.y });
  for (const home of [...grid.hives ?? [], ...grid.anthills ?? []]) for (const b of home.pool ?? []) if (b.inside && !(b._H?.hp <= 0)) add(b.k, { k: b.k, b, home, x: home.x + 0.5, y: home.y + 0.5 });
  return by;
}

// Empieza en (x, y). speed: la velocidad del reloj. Devuelve { people, animals, bugs } con cuántos se van, o null si ya hay una en marcha.
export function tipBalance(w, grid, rng, x, y, speed = 1) {
  if (grid.balance?.list.length) return null;
  const list = [], n = { people: 0, animals: 0, bugs: 0 };
  for (const l of everyone(w, grid).values()) {
    for (let left = l.length >> 1; left > 0; left--) {                    // sin repetir: cada uno tiene la misma suerte
      const [o] = l.splice(Math.floor(rng() * l.length), 1);
      o.d = Math.hypot(o.x - x, o.y - y); list.push(o);
      n[o.k === 'human' ? 'people' : BUGS.has(o.k) ? 'bugs' : 'animals']++;
    }
  }
  if (!list.length) return n;
  list.sort((a, b) => b.d - a.d);                                       // el más cercano, al final
  const end = Math.max(Math.hypot(x, y), Math.hypot(grid.w - x, y), Math.hypot(x, grid.h - y), Math.hypot(grid.w - x, grid.h - y)) + 2;
  grid.balance = { x, y, r: 0, lr: 0, v: end / (SECONDS * TICKS * Math.max(1, speed)), end, list, dust: [], at: null, n };
  return n;
}
function take(w, grid, B, o) {
  let hidden = !!o.home, size = 0.15, p = o;
  if (o.e != null) {
    const H = w.get(o.e, 'Health'); if (!H || H.hp <= 0) return;          // ya se había muerto de otra cosa
    const b = w.get(o.e, 'Brain'); hidden = !!(b?.inDen || b?.inside); p = w.get(o.e, 'Position');
    size = (o.k === 'human' ? 0.8 : SPECIES[o.k].scale ?? 1) * (w.has(o.e, 'Age') && lifeStage(w, o.e) === 'young' ? 0.6 : 1);
    H.hp = 0; H.cause = CAUSE;
  } else if (o.home && o.b.inside) { if (o.b._H?.hp <= 0) return; kill(grid, o.home, o.b, CAUSE); }
  else {
    p = o.c ?? o.b; if (p.gone) return;
    hidden = !!p.away || p.s === 'hib' || p.s === 'hole' || p.s === 'under' || (p.k === 'bat' && p.s === 'roost');
    if (o.c) size = (SIZE[p.k] ?? 0.3) * (p.young ? 0.5 : 1);
    die(p, CAUSE);
  }
  if (!hidden) B.dust.push({ k: o.k, x: p.x, y: p.y - (o.e == null ? p.z ?? 0 : 0), size });
}
// Un paso de la onda. Devuelve la cuenta { people, animals, bugs } cuando terminó.
export function balanceTick(w, grid) {
  const B = grid.balance;
  if (!B || B.done) return null;
  B.lr = B.r; B.r = Math.min(B.end, B.r + B.v);
  while (B.list.length && B.list[B.list.length - 1].d <= B.r) take(w, grid, B, B.list.pop());
  if (B.r < B.end) return null;
  B.done = true;
  return B.n;
}
export const balancing = grid => !!grid.balance && !grid.balance.done;
// Termina ya: antes de guardar, para que no se guarde un mundo a medio pesar.
export function endBalance(w, grid) { const B = grid.balance; if (B && !B.done) { for (const o of B.list.splice(0)) take(w, grid, B, o); B.v = B.end; } }
