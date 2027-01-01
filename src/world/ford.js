// El agua donde se hace pie: por dónde cruzan caminando la gente, las razas y los animales de tierra (v866). Hasta la v865 toda el agua era una pared para ellos.
// · fordAt dice qué casillas son: las que se ven claras. Es la misma cuenta que pinta el agua (paintBody, en render/water.js): la distancia a la orilla y lo hondo del fondo.
//   Lo oscuro, lo que está bajo el hielo y el borde del mapa no se caminan.
// · wadeCost: cuánto le cuesta a cada uno meterse. Nadie está obligado: el camino (ai/pathfinding.js) rodea por tierra si el rodeo es corto y cruza si le conviene. El elefante, el alce y
//   el oso entran tranquilos; al gato, la gallina, la oveja y los chiquitos les cuesta mucho más. Quien no hace pie flota (render/wade.js).
// · Nadie se queda a vivir ahí: no es lugar para dormir, construir ni nacer (grid.passable sigue diciendo que no). El que se queda parado en el agua sale a la orilla (fordStep).
// Los mutantes y la nutria no usan esto: nadan por su cuenta (ai/mutant-swim.js, otter-swim.js).
import { SPECIES } from '../data/species.js';
import { FIRST_LAND } from './biomes.js';
import { isleTile } from './ice-isle.js';
import { frozenTile } from './ice-sea.js';

const CLEAR = 8.6;                                                        // hasta qué tono de la escala del agua se hace pie
const memo = new WeakMap();
function mask(grid) {
  const { map, w: W, h: H } = grid, ver = `${map.version ?? 0}|${grid.lakeVersion ?? 0}|${grid.lakesFor ?? 0}|${map.seaLvl ?? ''}`, had = memo.get(grid);
  if (had?.ver === ver) return had.out;
  const N = W * H, bio = map.bio, sea = map.seaLvl ?? 0.45, out = new Uint8Array(N), far = new Uint8Array(N), q = [];
  const wet = i => (grid.lakeWet && grid.lakeId[i] >= 0 ? !!grid.lakeWet[i] : bio[i] < FIRST_LAND);
  for (let i = 0; i < N; i++) if (!wet(i) && !isleTile(map, i)) { far[i] = 1; q.push(i); }   // far: 1 en tierra, 2 pegada a la orilla...
  for (let k = 0; k < q.length; k++) {
    const i = q[k], x = i % W, r = far[i]; if (r > 5) continue;
    for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < N && !far[j] && wet(j)) { far[j] = r + 1; q.push(j); }
  }
  for (const i of q) {
    if (far[i] < 2 || frozenTile(map, i)) continue;
    const x = i % W, y = (i / W) | 0, d = far[i] - 1.5, dep = Math.min(1, Math.max(0, (sea - map.elev[i]) / 0.2)), L = grid.lakes?.[grid.lakeId?.[i]], rim = Math.min(x, y, W - 1 - x, H - 1 - y) / 7;
    let f = L && !L.sea ? 0.5 + Math.min(d * 2.88, 7) + dep * 4 : 0.3 + Math.min(d * 2.16, 5.2) + dep * 12.5;
    if (!(L && !L.sea) && rim < 1) f = f * rim + 16 * (1 - rim);
    if (f <= CLEAR) out[i] = 1;
  }
  memo.set(grid, { ver, out }); return out;
}
// ¿Se hace pie en esa casilla de agua? (sobre un muelle o un puente no: ahí no se pisa el fondo)
export const fordAt = (grid, i) => i >= 0 && !grid.built?.[i] && !!mask(grid)[i];
export const fordXY = (grid, x, y) => { const X = Math.floor(x), Y = Math.floor(y); return grid.inside(X, Y) && fordAt(grid, Y * grid.w + X); };

const COST = { elephant: 2, moose: 2, bear: 2.3, bigfoot: 2.3, cow: 3, deer: 3, unicorn: 3, gorilla: 5, human: 3.5, cat: 12, sheep: 7, goat: 7, hen: 9, chicken: 9, meerkat: 10 }, NEVER = new Set(['otter']);
// Lo que le cuesta una casilla de agua a esa especie (la tierra firme vale 1). 0: no entra caminando.
export function wadeCost(id, sp) {
  if (!id || sp?.mutant || NEVER.has(id)) return 0;
  return COST[id] ?? ((sp?.scale ?? 1) >= 0.6 ? 4 : 8);
}
export const SMALL_WADE = { jaguar: 3, anteater: 5, monkey: 7, tortoise: 9, squirrel: 10, hedgehog: 10, scorpion: 12, chameleon: 12, lizard: 10 };   // las criaturas chicas que andan por tierra (critters.js)
export const canFord = (w, e) => { const id = w.get(e, 'Species')?.id; return wadeCost(id, SPECIES[id]) > 0; };
export const AFOOT = COST.human;                                          // para buscar un camino de gente cuando no lo piensa nadie en particular (los viajes entre pueblos)

const STILL = 60;                                                         // pasos parado en el agua antes de salir
// Los animales grandes y la gente, después de moverse. m.ford: entró caminando (lo pone systems/movement.js).
export function fordStep(w, grid) {
  for (const e of w.query('Mover', 'Position')) {
    const m = w.get(e, 'Mover'); if (!m.ford) continue;
    const p = w.get(e, 'Position'), i = Math.floor(p.y) * grid.w + Math.floor(p.x), b = w.get(e, 'Brain');
    if (!fordAt(grid, i) || m.swim || m.aloft || m.stroke || b?.canoe != null || b?.over != null || b?.job?.aboard || w.has(e, 'Carcass')) { m.ford = 0; continue; }
    if (m.path.length || m.on || !b) { m.ford = 1; continue; }
    if (++m.ford > STILL) { m.ford = 0; m.swim = 2; m.ashore = 1; }       // flood.js lo lleva a la orilla
  }
}
// ¿Puede una criatura chica pisar ahí? Por donde se camina, o por el agua bajita si su camino pasa por ella (c.ford: world/ground-path.js).
export const treads = (grid, c, x, y) => grid.passable(Math.floor(x), Math.floor(y), false) || (!!c.ford && fordXY(grid, x, y));
const spots = new WeakMap();
// Una criatura chica en el agua: true si va cruzando a pie por su cuenta.
export function fording(grid, c, i, tick) {
  if (!c.ford || c.swim || !fordAt(grid, i)) return false;
  let s = spots.get(c); if (!s || tick - s.seen > 40 || Math.hypot(c.x - s.x, c.y - s.y) > 0.05) { if (s) { s.x = c.x; s.y = c.y; s.at = s.seen = tick; } else spots.set(c, s = { x: c.x, y: c.y, at: tick, seen: tick }); }
  s.seen = tick; if (tick - s.at < STILL) return true;
  c.ford = 0; return false;
}
