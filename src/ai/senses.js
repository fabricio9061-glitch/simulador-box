import { SPECIES } from '../data/species.js';
import { canBreed, wildCount, popCap } from '../systems/reproduction.js';
import { lifeStage } from '../entities/spawn.js';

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
// Cambio de presa: si de una especie salvaje quedan muy pocos en la isla, los depredadores la dejan tranquila
// (comen otra cosa) salvo que estén muertos de hambre. Así ninguna presa se extingue por la caza.
// Escasa = menos de ~45 % del tope de la isla (al menos 4).
const scarce = (w, o, tick) => {
  if (tick == null || w.has(o, 'Livestock') || w.has(o, 'Person')) return false;
  const id = w.get(o, 'Species').id;
  return wildCount(w, id, tick) < Math.max(4, Math.round(popCap(SPECIES[id]) * 0.45));
};
export const preyNear = (w, e, r, tick) => {
  const starving = (w.get(e, 'Needs')?.hunger ?? 1) < 0.15;
  return nearest(w, e, r, o => alive(w, o) && isPredatorOf(w, e, o) && !w.get(o, 'Livestock')?.penned && !w.get(o, 'Brain')?.inDen
    && (starving || (!guarded(w, o) && !scarce(w, o, tick))));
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
