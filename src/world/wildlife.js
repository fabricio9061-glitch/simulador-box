import { TICKS_PER_DAY } from '../core/time.js';
import { B } from './biomes.js';
import { spawnAnimal } from '../entities/spawn.js';
import { findPath } from '../ai/pathfinding.js';
import { allVillages } from './kingdoms.js';
import { SPECIES } from '../data/species.js';
import { popCap } from '../systems/reproduction.js';

// Equilibrio de la fauna: si una especie salvaje queda casi extinguida, al amanecer llega un grupo nuevo desde
// algún rincón lejos de las aldeas (como si cruzara desde el continente). Así no desaparecen los lobos, los osos
// ni las gallinas, y los zorros siempre tienen conejos que cazar. Como mucho una llegada cada 3 días por especie.
const WILD = {
  wolf: { min: 1, group: 2, biomes: [B.forest, B.hills], name: 'Llegó una manada de lobos' },
  bear: { min: 1, group: 1, biomes: [B.hills, B.mountain, B.forest], name: 'Llegó un oso' },
  fox: { min: 1, group: 1, biomes: [B.forest, B.meadow], name: 'Llegó un zorro' },
  cow: { min: 2, group: 2, biomes: [B.meadow, B.savanna], name: 'Llegaron vacas salvajes' },
  sheep: { min: 1, group: 2, biomes: [B.hills, B.meadow], name: 'Llegaron ovejas salvajes' },
  rabbit: { min: 2, group: 2, biomes: [B.meadow, B.savanna, B.forest], name: 'Llegó una camada de conejos' },
  chicken: { min: 2, group: 2, biomes: [B.savanna, B.meadow], name: 'Llegaron gallinas salvajes' },
};
const EVERY = 3 * TICKS_PER_DAY;

export function wildlifeSystem(w, grid, rng, tick, root) {
  if (tick % TICKS_PER_DAY !== Math.floor(TICKS_PER_DAY * 0.27)) return null;      // al amanecer
  const n = {};
  for (const e of w.query('Species', 'Health')) { const id = w.get(e, 'Species').id; if (WILD[id] && !w.has(e, 'Livestock')) n[id] = (n[id] ?? 0) + 1; }
  grid.wildAt ??= {};
  const centers = allVillages(root).map(v => v.center).filter(Boolean);
  for (const [id, s] of Object.entries(WILD)) {
    const room = popCap(SPECIES[id]) - (n[id] ?? 0);                    // nunca pasarse del tope de la especie
    if (room <= 0 || (n[id] ?? 0) >= Math.min(s.min, popCap(SPECIES[id]) - 1) || tick - (grid.wildAt[id] ?? -EVERY) < EVERY) continue;
    let c = null;
    for (let k = 0; k < 40 && !c; k++) {                                     // lejos de toda aldea
      const t = grid.randomTile(rng, s.biomes);
      if (t && centers.every(([x, y]) => Math.hypot(t[0] - x, t[1] - y) > 28)) c = t;
    }
    if (!c) continue;
    grid.wildAt[id] = tick;
    for (let i = 0; i < Math.min(s.group, room); i++) {
      let t = grid.nearbyTile(rng, c[0], c[1], 3) ?? c;
      if (!findPath(grid, c[0], c[1], t[0], t[1], { maxNodes: 200 })) t = c;
      spawnAnimal(w, rng, id, t[0], t[1], { ageFrac: 0.25 + rng() * 0.3, sex: s.group > 1 ? (i % 2 ? 'F' : 'M') : null });
    }
    return `${s.name} a la isla`;                                     // una noticia por día
  }
  return null;
}
