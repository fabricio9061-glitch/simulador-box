import { TICKS_PER_DAY } from '../core/time.js';
import { B } from './biomes.js';
import { spawnAnimal } from '../entities/spawn.js';
import { findPath } from '../ai/pathfinding.js';
import { allVillages } from './kingdoms.js';
import { SPECIES } from '../data/species.js';

// Equilibrio de la fauna: si una especie salvaje queda casi extinguida, al amanecer llega un grupo nuevo desde
// algún rincón lejos de las aldeas (como si cruzara desde el continente). Así no desaparecen los lobos, los osos
// ni las gallinas, y los zorros siempre tienen conejos que cazar. Como mucho una llegada cada 3 días por especie.
const WILD = {
  wolf: { biomes: [B.forest, B.hills], name: 'lobos', one: 'Llegó un lobo' },
  bear: { biomes: [B.hills, B.mountain, B.forest], name: 'osos', one: 'Llegó un oso' },
  fox: { biomes: [B.forest, B.meadow], name: 'zorros', one: 'Llegó un zorro' },
  rabbit: { biomes: [B.meadow, B.savanna, B.forest], name: 'conejos', one: 'Llegó un conejo' },
  chicken: { biomes: [B.savanna, B.meadow], name: 'gallinas salvajes', one: 'Llegó una gallina salvaje' },
  cow: { biomes: [B.meadow, B.savanna], name: 'vacas salvajes', one: 'Llegó una vaca salvaje' },
  sheep: { biomes: [B.hills, B.meadow], name: 'ovejas salvajes', one: 'Llegó una oveja salvaje' },
  deer: { biomes: [B.forest, B.meadow], name: 'ciervos', one: 'Llegó un ciervo' },
  goat: { biomes: [B.hills, B.mountain], name: 'cabras monteses', one: 'Llegó una cabra montés' },
  boar: { biomes: [B.forest], name: 'jabalíes', one: 'Llegó un jabalí' },
  mouse: { biomes: [B.meadow, B.savanna, B.forest], name: 'ratones de campo', one: 'Llegó un ratón de campo' },
  snake: { biomes: [B.savanna, B.meadow, B.hills], name: 'serpientes', one: 'Llegó una serpiente' },
};
export const PAIRS = 2;                                  // cada especie necesita al menos 2 machos y 2 hembras para criar
const EVERY = 3 * TICKS_PER_DAY;

export function wildlifeSystem(w, grid, rng, tick, root) {
  if (tick % TICKS_PER_DAY !== Math.floor(TICKS_PER_DAY * 0.27)) return null;      // al amanecer
  const sex = {};
  for (const e of w.query('Species', 'Health')) {
    const id = w.get(e, 'Species').id;
    if (WILD[id] && !w.has(e, 'Livestock')) { const k = (sex[id] ??= { M: 0, F: 0 }); k[w.get(e, 'Sex').sex]++; }
  }
  grid.wildAt ??= {};
  const centers = allVillages(root).map(v => v.center).filter(Boolean);
  for (const [id, s] of Object.entries(WILD)) {
    const k = sex[id] ?? { M: 0, F: 0 }, needM = Math.max(0, PAIRS - k.M), needF = Math.max(0, PAIRS - k.F);
    if (needM + needF === 0 || tick - (grid.wildAt[id] ?? -EVERY) < EVERY) continue;   // faltan parejas: llegan las que faltan
    let c = null;
    for (let t = 0; t < 40 && !c; t++) {                                     // lejos de toda aldea
      const q = grid.randomTile(rng, s.biomes);
      if (q && centers.every(([x, y]) => Math.hypot(q[0] - x, q[1] - y) > 28)) c = q;
    }
    if (!c) continue;
    grid.wildAt[id] = tick;
    const list = [...Array(needM).fill('M'), ...Array(needF).fill('F')];
    for (const sx of list) {
      let t = grid.nearbyTile(rng, c[0], c[1], 3) ?? c;
      if (!findPath(grid, c[0], c[1], t[0], t[1], { maxNodes: 200 })) t = c;
      spawnAnimal(w, rng, id, t[0], t[1], { ageFrac: 0.25 + rng() * 0.3, sex: sx });
    }
    return list.length === 1 ? `${s.one} a la isla` : `Llegaron ${list.length} ${s.name} a la isla`;               // una noticia por día
  }
  return null;
}
