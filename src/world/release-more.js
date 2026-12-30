import { being } from './being.js';
import { releaseFlies } from './flies.js';
import { releaseDragonflies } from './dragonflies.js';
import { releaseMosquitoes } from './mosquitoes.js';
import { releaseMaggots } from './maggots.js';
import { releaseBeetles } from './beetles.js';
import { releaseSpiders } from './spiders.js';
// Vida → Murciélagos, Grillos, Orugas y Moscas: soltarlos donde se toca, como a los demás.
// (Módulo aparte para que una versión vieja guardada en caché de critters.js o insects.js no rompa el juego.)
import { caveBats } from './critters.js';
import { BUTTERFLIES } from './insects.js';
import { releaseToritos } from './toritos.js';
import { releaseWorms } from './worms.js';
import { newBugLife } from './insect-life.js';
import { TICKS_PER_DAY } from '../core/time.js';

// Aparecen donde se tocó y vuelan a la cueva más cercana, que pasa a tener 4 más (al anochecer salen a cazar).
export function releaseBats(grid, x, y, rng = Math.random) {
  const caves = grid.caves ?? [];
  if (!caves.length) return 'Los murciélagos duermen en cuevas: en este mapa no hay ninguna';
  let k = 0; caves.forEach((c, i) => { if (Math.hypot(c.x - x, c.y - y) < Math.hypot(caves[k].x - x, caves[k].y - y)) k = i; });
  const c = caves[k];
  for (let i = 0; i < 4; i++) grid.critters.push(being({ k: 'bat', sex: i % 2 ? 'M' : 'F', cave: k, x: x + 0.5 + (rng() - 0.5) * 1.5, y: y + 0.5 + (rng() - 0.5) * 1.5, z: 0.8, zt: 1.5, s: 'home', t: 0, vx: 0, vy: 0, cx: c.x + 0.5, cy: c.y + 0.5, face: 1, ph: rng() * 6 }));
  c.bats = caveBats(grid, k);
  return `Cuatro murciélagos vuelan a la ${c.name ?? 'cueva'}: de día duermen colgados y al anochecer salen a cazar mosquitos, moscas, mariposas, grillos y saltamontes`;
}
const sexOf = rng => rng() < 0.5 ? 'M' : 'F';
// Grillos y orugas sueltos (4), o un enjambre de moscas que se suma a la cuenta de la isla.
export function releaseSmall(grid, kind, x, y, tick, rng = Math.random) {
  if (kind === 'fly') { grid.bugs ??= []; return releaseFlies(grid, x, y, tick, rng); }
  if (kind === 'spider') return releaseSpiders(grid, x, y, tick, rng);
  if (kind === 'dragonfly' || kind === 'nymph') return releaseDragonflies(grid, kind, x, y, tick, rng);
  if (kind === 'worm') return releaseWorms(grid, x, y, tick, rng);
  if (kind === 'isoca' || kind === 'torito') return releaseToritos(grid, kind, x, y, tick, rng);
  if (kind === 'mosquito' || kind === 'wriggler') return releaseMosquitoes(grid, kind, x, y, tick, rng);
  if (kind === 'maggot') return releaseMaggots(grid, x, y, tick, rng);
  if (kind === 'beetle') return releaseBeetles(grid, x, y, tick, rng);
  const bugs = grid.bugs ??= [];
  for (let k = 0; k < 4; k++) {
    const bx = x + 0.5 + (rng() - 0.5) * 2, by = y + 0.5 + (rng() - 0.5) * 2, face = rng() < 0.5 ? -1 : 1;
    if (kind === 'cricket') bugs.push(being({ k: 'cricket', out: 1, x: bx, y: by, z: 0, s: 'sit', t: Math.floor(rng() * 200), face, sex: sexOf(rng), young: false, born: tick, dies: tick + (12 + rng() * 10) * TICKS_PER_DAY }));
    else bugs.push(being({ k: 'caterpillar', out: 1, x: bx, y: by, z: 0, s: 'crawl', t: 0, c: Math.floor(rng() * BUTTERFLIES.length), face, sex: sexOf(rng), born: tick, dies: tick + (2 + rng() * 2) * TICKS_PER_DAY, ph: rng() * 6 }));
  }
  return kind === 'cricket' ? 'Soltaste grillos: de día se esconden en el pasto y de noche cantan' : 'Soltaste orugas: comen hojas y en unos días se hacen mariposa';
}
