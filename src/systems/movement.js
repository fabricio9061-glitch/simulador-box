import { SPECIES } from '../data/species.js';
import { lifeStage } from '../entities/spawn.js';
import { stepOn, ROAD } from '../world/roads.js';
import { burst } from '../core/fx.js';

// Avanza por el camino calculado. La velocidad depende de especie, genes, si corre y del terreno.
export function movementSystem(w, grid) {
  for (const e of w.query('Mover', 'Position')) {
    const m = w.get(e, 'Mover');
    if (!m.path.length) { m.run = false; continue; }
    const p = w.get(e, 'Position'), sp = SPECIES[w.get(e, 'Species').id], g = w.get(e, 'Genes');
    const [nx, ny] = m.path[0];
    const cost = grid.cost(nx, ny, m.gates ?? !!sp.opensGates);   // m.gates: una vaca guiada cruza la puerta
    if (cost === Infinity) { m.path.length = 0; m.blocked = true; continue; }   // alguien pintó agua en el camino
    const stage = lifeStage(w, e), ageMul = stage === 'adult' ? 1 : 0.85;   // crías y viejos son más lentos
    const speed = (m.run ? sp.run : sp.walk) * g.speed * ageMul * (w.has(e, 'Sick') ? 0.5 : 1) / Math.sqrt(cost);   // enfermo: a media marcha
    const tx = nx + 0.5, ty = ny + 0.5, dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
    if (dx) p.face = Math.sign(dx);
    if (d <= speed) {
      p.x = tx; p.y = ty; m.path.shift();
      if (grid.road && w.has(e, 'Person')) {                     // los aldeanos gastan el pasto y forman caminos
        const r = stepOn(grid, ny * grid.w + nx);
        if (r === ROAD.DIRT && Math.random() < (m.run ? 0.5 : 0.15)) burst(tx, ty + 0.3, 'dust');
      }
    }
    else { p.x += dx / d * speed; p.y += dy / d * speed; }
  }
}
