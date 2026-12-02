import { SPECIES } from '../data/species.js';
import { TICKS_PER_DAY } from '../core/time.js';

// Crea un animal con todos sus componentes. ageFrac = edad inicial como fracción de su vida.
export function spawnAnimal(w, rng, speciesId, x, y, ageFrac = 0.3) {
  const sp = SPECIES[speciesId], e = w.create();
  const vary = (sd) => 1 + rng.gauss() * sd;
  w.add(e, 'Position', { x: x + 0.5, y: y + 0.5, face: rng() < 0.5 ? 1 : -1 });
  w.add(e, 'Species', { id: speciesId });
  w.add(e, 'Sex', { sex: rng() < 0.5 ? 'M' : 'F' });
  w.add(e, 'Age', { ticks: Math.floor(ageFrac * sp.maxAgeDays * TICKS_PER_DAY), max: Math.floor(sp.maxAgeDays * TICKS_PER_DAY * vary(0.1)) });
  w.add(e, 'Genes', {
    speed: clamp(vary(0.08), 0.75, 1.3), stamina: clamp(vary(0.08), 0.75, 1.3), size: clamp(vary(0.06), 0.8, 1.2),
    color: sp.colors[Math.floor(rng() * sp.colors.length)],
  });
  w.add(e, 'Health', { hp: sp.maxHp, max: sp.maxHp });
  w.add(e, 'Needs', { hunger: 0.6 + rng() * 0.4, energy: 0.6 + rng() * 0.4 });
  w.add(e, 'Mover', { path: [], run: false });
  w.add(e, 'Brain', { job: null, nextThink: Math.floor(rng() * 10), asleep: false, label: 'Pensando' });
  return e;
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
