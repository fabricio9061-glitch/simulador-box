// Viajeros: a un pueblo que crece solo y anda bien (camas libres y comida de sobra) llegan familias de afuera.
// Así un pueblo próspero se llena como una ciudad, sin esperar solo a los nacimientos.
import { TICKS_PER_DAY } from '../core/time.js';
import { spawnAnimal } from '../entities/spawn.js';
import { assignHome } from './village.js';
import { foodIn } from '../ai/jobs/villager-jobs.js';
import { factionOf } from './kingdoms.js';

export function migrationSystem(w, grid, towns, rng, tick, pop) {
  if (tick % TICKS_PER_DAY !== 1800) return [];
  const news = [];
  for (const v of towns) {
    if (v.auto === false || v.storage == null || !w.has(v.storage, 'Inventory')) continue;
    const people = pop[v.id ?? 0] ?? 0;
    if (people < 2) continue;
    let beds = 0;
    for (const h of v.huts) if (w.has(h, 'Structure')) beds += w.get(h, 'Structure').beds ?? 0;
    const free = beds - people, food = foodIn(w.get(v.storage, 'Inventory'));
    if (free < 2 || food < people * 3 || rng() > 0.75) continue;
    const n = Math.min(free, 2 + (rng() < 0.4 ? 1 : 0)), [cx, cy] = v.center;
    for (let i = 0; i < n; i++) {
      const t = grid.nearbyTile(rng, cx, cy, 6) ?? v.center;
      const e = spawnAnimal(w, rng, 'human', t[0], t[1], { ageFrac: 0.15 + rng() * 0.12, sex: i % 2 ? 'F' : 'M' });
      assignHome(w, v, e);
    }
    (v.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text: `Llegaron ${n} viajeros a vivir en ${factionOf(v).name}` });
    news.push(v);
  }
  return news;
}
