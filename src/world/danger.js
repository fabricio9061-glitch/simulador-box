import { TICKS_PER_DAY } from '../core/time.js';

// Memoria de peligros: cuando un aldeano ve o sufre un ataque de un lobo o un oso, la aldea recuerda ese lugar
// unos días. Mientras tanto, para juntar bayas, talar o pescar eligen otros lugares si los hay, y los niños
// que andan cerca vuelven corriendo a casa. Cuantas más veces pasó algo ahí, más tiempo lo recuerdan.
// En el mapa no se dibuja nada: al dueño no le gustaban los carteles rojos (v350).
const RADIUS = 7, MAX = 24;

export function noteDanger(grid, x, y, kind, tick, hurt = false) {
  const list = grid.dangers ??= [];
  const days = hurt ? 3 : 1;
  let z = list.find(d => Math.hypot(d.x - x, d.y - y) < RADIUS * 0.8);
  if (z) {                                                     // ya lo conocían: lo recuerdan por más tiempo
    z.x = (z.x * 3 + x) / 4; z.y = (z.y * 3 + y) / 4; z.n++;
    z.until = Math.max(z.until, tick + Math.round(days * TICKS_PER_DAY * Math.min(3, 1 + z.n * 0.3))); z.kind = kind;
    if (hurt) z.hurt = true;
    return null;
  }
  z = { x, y, kind, n: 1, until: tick + Math.round(days * TICKS_PER_DAY), hurt, since: tick };
  list.push(z);
  if (list.length > MAX) list.sort((a, b) => b.until - a.until).length = MAX;
  return z;                                                    // lugar nuevo: vale avisar
}

// ¿Cuánto "pesa" el peligro en esta casilla? 0 = tranquilo. Se usa como distancia extra al elegir adónde ir.
export function dangerAt(grid, x, y, tick) {
  let p = 0;
  for (const d of grid.dangers ?? []) {
    if (d.until <= tick) continue;
    const r = Math.hypot(d.x - x, d.y - y);
    if (r < RADIUS) p += (d.hurt ? 14 : 6) * (1 - r / RADIUS) + 2;
  }
  return Math.min(16, p);                                      // un rodeo razonable, no ir al otro lado de la isla
}

export function dangerSystem(grid, tick) {
  if (tick % 100 || !grid.dangers?.length) return;
  grid.dangers = grid.dangers.filter(d => d.until > tick);
}
