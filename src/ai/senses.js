import { SPECIES } from '../data/species.js';
import { canBreed, wildCount, popCap } from '../systems/reproduction.js';
import { lifeStage } from '../entities/spawn.js';
import { hash } from '../core/rng.js';
import { TICKS_PER_DAY } from '../core/time.js';

// Entidad más cercana dentro del radio que cumpla el filtro. Devuelve { e, d } o null.
export function nearest(w, from, radius, filter) {
  const p = w.get(from, 'Position');
  let best = null, bd = radius;
  for (const e of w.query('Position', 'Species')) {
    if (e === from || !filter(e)) continue;
    const q = w.get(e, 'Position'), d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d < bd) { bd = d; best = e; }
  }
  return best == null ? null : { e: best, d: bd };
}

const alive = (w, e) => w.has(e, 'Health');
export const isPredatorOf = (w, hunter, prey) => {
  const sp = SPECIES[w.get(hunter, 'Species').id], id = w.get(prey, 'Species').id;
  if ((sp.prey ?? []).includes(id)) return true;
  return (sp.hungryPrey ?? []).includes(id) && (w.get(hunter, 'Needs')?.hunger ?? 1) < 0.3;   // el oso hambriento ataca aldeanos (si no encuentra bayas)
};
// ¿Le tiene miedo? Las presas temen a sus depredadores; los aldeanos, además, a los lobos.
const fears = (w, e, o) => isPredatorOf(w, o, e) || (w.has(o, 'Soldier') && SPECIES[w.get(e, 'Species').id].prey && w.get(e, 'Health').hp < w.get(e, 'Health').max * 0.65) || (SPECIES[w.get(e, 'Species').id].fears ?? []).includes(w.get(o, 'Species').id);

// Depredador despierto a la vista (dormido ve la mitad).
export function threatNear(w, e) {
  const sp = SPECIES[w.get(e, 'Species').id], asleep = w.get(e, 'Brain').asleep, r = asleep ? sp.sight * (sp.alert ?? 0.5) : sp.sight, p = w.get(e, 'Position');
  return nearest(w, e, r, o => {
    if (!alive(w, o) || w.get(o, 'Brain').asleep || !fears(w, e, o)) return false;
    const st = SPECIES[w.get(o, 'Species').id].stealth;               // la serpiente entre el pasto se ve recién de cerca
    if (!st) return true;
    const q = w.get(o, 'Position');
    return Math.hypot(q.x - p.x, q.y - p.y) <= r * st;
  });
}
export const carcassNear = (w, e, r) => nearest(w, e, r, o => w.has(o, 'Carcass'));
// En grupo se está más seguro: un lobo o un oso no se anima con un aldeano que tiene a otro adulto al lado
// (salvo que se esté muriendo de hambre).
export function guarded(w, prey) {
  if (!w.has(prey, 'Person')) return false;
  const p = w.get(prey, 'Position');
  for (const o of w.query('Person', 'Health', 'Position')) {
    if (o === prey || w.has(o, 'Mood') && w.get(o, 'Mood').break) continue;
    if (lifeStage(w, o) === 'young') continue;                       // un niño no espanta a nadie
    const q = w.get(o, 'Position');
    if (Math.hypot(q.x - p.x, q.y - p.y) <= 3) return true;
  }
  return false;
}
// Presas escasas, más escondidas: cuando de una especie salvaje quedan pocos (menos del 60 % de lo que cabe en la isla), los que sobreviven son los más ariscos y
// pasan buena parte del día metidos en la madriguera o el monte. Cada día una parte de ellos (más cuantos menos quedan)
// no se deja ver por los cazadores. No es un escudo: el que sale igual puede caer, y un cazador muerto de hambre busca
// mejor. Así las presas bajan mucho pero suelen quedar unas pocas para volver a crecer, y los cazadores pasan hambre.
export const hidden = (w, o, tick) => {
  if (tick == null || w.has(o, 'Livestock') || w.has(o, 'Person')) return false;
  const id = w.get(o, 'Species').id, low = Math.max(4, Math.round(popCap(SPECIES[id]) * 0.6)), n = wildCount(w, id, tick);
  if (n >= low) return false;
  return hash(o, Math.floor(tick / TICKS_PER_DAY), 77) < 0.25 + 0.6 * (1 - n / low);
};
// Las gallinas duermen trepadas a una rama: de noche ni el zorro ni la serpiente las alcanzan.
const roosting = (w, o) => w.get(o, 'Brain')?.asleep && SPECIES[w.get(o, 'Species').id].roosts && !w.has(o, 'Livestock');
export const preyNear = (w, e, r, tick) => {
  const starving = (w.get(e, 'Needs')?.hunger ?? 1) < 0.15;
  return nearest(w, e, r, o => alive(w, o) && isPredatorOf(w, e, o) && !w.get(o, 'Livestock')?.penned && !w.get(o, 'Brain')?.inDen && !roosting(w, o)
    && (starving ? hash(o, e, Math.floor((tick ?? 0) / 600)) < 0.35 || !hidden(w, o, tick) : !guarded(w, o) && !hidden(w, o, tick)));
};
export const tileOf = p => [Math.floor(p.x), Math.floor(p.y)];

// Hembra de la misma especie lista para aparearse, dentro del doble de la vista.
export function mateNear(w, e, tick) {
  const id = w.get(e, 'Species').id, sp = SPECIES[id];
  return nearest(w, e, sp.sight * 2, o => w.get(o, 'Species').id === id && w.get(o, 'Sex')?.sex === 'F' && canBreed(w, o, tick)
    && (id !== 'human' || w.get(e, 'Family')?.partner === o));        // los aldeanos, solo con su pareja
}

// Huevos sueltos al alcance (zorros y serpientes se los comen). Los del gallinero cercado quedan a salvo.
export function eggNear(w, e, r) {
  const p = w.get(e, 'Position');
  let best = null, bd = r;
  for (const g of w.query('Egg', 'Position')) {
    if (w.get(g, 'Egg').penned) continue;
    const q = w.get(g, 'Position'), d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d < bd) { bd = d; best = g; }
  }
  return best == null ? null : { e: best, d: bd };
}
