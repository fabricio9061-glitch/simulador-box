import { SPECIES } from '../data/species.js';
import { canBreed } from '../systems/reproduction.js';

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
  const sp = SPECIES[w.get(e, 'Species').id], asleep = w.get(e, 'Brain').asleep;
  return nearest(w, e, asleep ? sp.sight * (sp.alert ?? 0.5) : sp.sight, o => alive(w, o) && !w.get(o, 'Brain').asleep && fears(w, e, o));
}
export const carcassNear = (w, e, r) => nearest(w, e, r, o => w.has(o, 'Carcass'));
export const preyNear = (w, e, r) => nearest(w, e, r, o => alive(w, o) && isPredatorOf(w, e, o) && !w.get(o, 'Livestock')?.penned);
export const tileOf = p => [Math.floor(p.x), Math.floor(p.y)];

// Hembra de la misma especie lista para aparearse, dentro del doble de la vista.
export function mateNear(w, e, tick) {
  const id = w.get(e, 'Species').id, sp = SPECIES[id];
  return nearest(w, e, sp.sight * 2, o => w.get(o, 'Species').id === id && w.get(o, 'Sex')?.sex === 'F' && canBreed(w, o, tick)
    && (id !== 'human' || w.get(e, 'Family')?.partner === o));        // los aldeanos, solo con su pareja
}
