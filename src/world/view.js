// Lo que tapa la vista. Nadie ve a través de las cosas: entre el que mira y lo que busca puede haber árboles, matas, piedras,
// cactus, paredes, casas o un paredón de la sierra. Vale igual para todos: cazadores, presas, criaturas chicas y gente.
// · Se mira por encima: cada uno tiene los ojos a su altura (el elefante ve por arriba de las matas y las piedras; el conejo, no) y lo que se
//   mira también tiene su alto (de un ciervo detrás de un arbusto asoma la cabeza; de un zorro, nada). El que se agacha se tapa mejor.
// · Un árbol solo tapa a medias (se ve por los costados del tronco); dos o más, uno atrás del otro, tapan del todo.
// · Desde arriba de una barranca se ve lo de abajo, salvo lo que queda pegado al pie; desde abajo no se ve lo que hay arriba, lejos del borde.
// · La cerca, el pasto y los sembrados no tapan (el que se esconde quieto entre el pasto está en ai/senses.js: hidden).
// El ruido y el olor pasan igual: detrás de una piedra no se lo ve, pero se lo puede oír (ai/mind.js) y oler (ai/smell.js).
import { SPECIES } from '../data/species.js';
import { lifeStage } from '../entities/spawn.js';
import { CACTUS } from './solid.js';

let G = null;
export const viewGrid = grid => { G = grid; };

// Altos, en casillas (una persona mide 1). wide: hasta qué distancia del centro de la casilla tapa.
const BUSH = 1, ROCK = 1.15, SPINE = 1, TREE = 3, WALL = 2, HOUSE = 2.6, STEP = 1.6, VEIL = 0.6;
const SOLID = { 2: WALL, 11: WALL };                                      // muro y empalizada (BUILD, en world/build.js)
const TALL = { human: 1.02, wolf: 0.8, cow: 1.15, lion: 1, fox: 0.55, dog: 0.65, cat: 0.35, mouse: 0.12, rabbit: 0.35, chicken: 0.4, pig: 0.75, boar: 0.8, otter: 0.35, meerkat: 0.35, ratel: 0.4, aardvark: 0.65, snake: 0.12, viper: 0.12, cobra: 0.15, boa: 0.15 };
export const eyeOf = id => TALL[id] ?? 0.1 + 0.92 * Math.min(6, SPECIES[id]?.scale ?? 1);
const LOW_JOBS = new Set(['Graze', 'Grub', 'Drink', 'EatBerries']);

// Cuánto se ve de alto un animal grande o una persona ahora. look: es el que mira (el que pasta tiene los ojos abajo).
export function tallOf(w, e, look = false) {
  const b = w.get(e, 'Brain'), j = b?.job, m = w.get(e, 'Mover'); let h = eyeOf(w.get(e, 'Species')?.id);
  if (w.has(e, 'Age') && lifeStage(w, e) === 'young') h *= 0.6;
  if (b?.asleep || b?.resting) h *= 0.55;
  else if (look && LOW_JOBS.has(j?.type) && !j.scan && !m?.path?.length) h *= 0.5;
  else if (!look && !m?.run && (j?.type === 'Hunt' || m?.sneak)) h *= 0.6;   // agazapado
  if (b?.perched != null) h += 1.5;
  return h + (j?.type === 'Sentinel' ? j.pz ?? 0 : 0);
}
const SIZE = { fairy: 0.5, jaguar: 0.75, polar: 1.1, monkey: 0.5, anteater: 0.6, dragon: 2.5, camazotz: 1.2, caiman: 0.3, seal: 0.45, leopard: 0.45, penguin: 0.55, heron: 0.7, vulture: 0.5, eagle: 0.5, sloth: 0.4 };
export const tallC = c => (SIZE[c.k ?? c.id] ?? 0.25) * (c.s === 'stalk' ? 0.6 : 1) + Math.max(0, c.z ?? 0);

function blockAt(i) {
  if (G.tree[i]) return TREE;
  if (G.ore?.[i]) return ROCK;
  const b = SOLID[G.built?.[i]]; if (b) return b;
  if (G.blocked?.[i]) return HOUSE;
  if (G.bush[i]) return BUSH;
  return G.herb && CACTUS.has(G.herb[i]) ? SPINE : 0;
}
// Cuánto tapa lo que hay entre dos puntos: 0 nada, 1 o más del todo. eye y top: el alto de los ojos y de lo mirado.
export function cover(x0, y0, x1, y1, eye = 1, top = 1) {
  if (!G) return 0;
  const W = G.w, H = G.h, dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy); if (d < 1) return 0;
  const a = Math.floor(y0) * W + Math.floor(x0), z = Math.floor(y1) * W + Math.floor(x1), lev = G.height?.lev, n = Math.ceil(d * 2);
  const za = lev ? (lev[a] ?? 0) * STEP : 0, h0 = za + eye, h1 = (lev ? (lev[z] ?? 0) * STEP : 0) + top;
  let last = a, veil = 0;
  for (let k = 1; k < n; k++) {
    const f = k / n, x = Math.floor(x0 + dx * f), y = Math.floor(y0 + dy * f); if (x < 0 || y < 0 || x >= W || y >= H) continue;
    const i = y * W + x; if (i === last || i === a || i === z) continue; last = i;
    const ray = h0 + (h1 - h0) * f, g = lev ? lev[i] * STEP : 0;
    if (g >= ray) return 1;                                               // el borde de la barranca
    const b = blockAt(i); if (!b || g + b <= ray) continue;
    if (Math.abs((x + 0.5 - x0) * dy - (y + 0.5 - y0) * dx) / d > 0.46) continue;   // la línea apenas roza la casilla: se ve por el costado
    if (b !== TREE) return 1;
    if ((veil += VEIL) >= 1) return veil;
  }
  return veil;
}
// ¿Llega a verlo a esa distancia, si alcanza a ver r casillas? El árbol que tapa a medias deja ver menos lejos.
export const inView = (c, d, r) => c < 1 && d <= r * (1 - 0.5 * c);
export const coverECS = (w, e, o, p = w.get(e, 'Position'), q = w.get(o, 'Position')) => cover(p.x, p.y, q.x, q.y, tallOf(w, e, true), tallOf(w, o));
// Desde el aire, lo que tapa es la copa del árbol que tiene encima.
export const underCanopy = (x, y) => !!G?.tree[Math.floor(y) * G.w + Math.floor(x)];
