// El ruido de quien se acerca puede despertar al dormido (1 ene). Vale para los animales grandes, los chicos y la gente.
// · Cuánto ruido hace el otro (ai/mind.js, noiseOf): el que corre o pelea se oye de lejos; el que camina, de cerca; el que acecha, casi nada. Los pesados, más.
// · Cuán profundo duerme cada uno: su oído, cuánto cuida el sueño su especie (alert), su carácter, la edad y cuánto sueño tiene. El rendido casi no oye; el león bien comido, tampoco.
// · Qué ruido es: los suyos y los que quiere no lo despiertan casi nunca. En los animales de verdad también cuenta qué significa el sonido, no solo el volumen
//   (dpag.ox.ac.uk/publications/1250111, en roedores). Y si ya se levantó por nada, la próxima le presta menos atención.
// · Puede pasar o no: se sortea cada segundo que el ruido sigue ahí. Al abrir los ojos mira hacia el ruido; si no hay peligro y le queda sueño, se vuelve a dormir.
// Del que le da miedo ya se despertaba enseguida si lo oía (Sleep, en ai/jobs/animal-jobs.js). Las cifras son nuestras.
import { SPECIES } from '../data/species.js';
import { roll } from '../core/roll.js';
import { hearRange, noiseOf } from './mind.js';
import { hearC } from '../world/critter-mind.js';
import { liking, FOND } from './kith.js';
import { count } from './ethology.js';

const LOUD = 1.4, KIN = 0.4, WALL = 0.5, EVERY = 10, CALM = 900;
// Los que hacen ruido en este paso: [entidad, su Position, cuánto ruido...]. Una sola lista para todos los dormidos.
let heardAt = null, heardW = null, loud = [];
function loudNow(w, tick) {
  if (heardAt === tick && heardW === w) return loud;
  heardAt = tick; heardW = w; loud = [];
  const L = roll(w);
  for (let i = 0; i < L.length; i += 2) {
    const b = w.get(L[i], 'Brain'); if (!b || b.asleep || b.inside || b.inDen || b.buried || !w.has(L[i], 'Health') || w.get(L[i], 'Mover')?.aloft) continue;
    const r = noiseOf(w, L[i]); if (r >= LOUD) loud.push(L[i], L[i + 1], r);
  }
  return loud;
}
// Las veces que se levantó por nada hace poco (no se guarda con la partida).
const woken = new WeakMap();
const used = (x, tick) => { const W = woken.get(x); return W && tick >= W.at ? 1 / (1 + 0.6 * W.n * Math.max(0, 1 - (tick - W.at) / CALM)) : 1; };
const note = (x, tick) => { const W = woken.get(x); woken.set(x, { n: W && tick >= W.at && tick - W.at < CALM ? W.n + 1 : 1, at: tick }); };
// Qué lo despierta: { e, x, y } o null. reach(ruido): hasta dónde lo oye dormido. mild(quién): cuánto menos le importa.
function rouse(w, x, y, tick, rng, self, reach, mild) {
  const L = loudNow(w, tick);
  for (let i = 0; i < L.length; i += 3) {
    const q = L[i + 1], dx = q.x - x, dy = q.y - y; if (L[i] === self || dx > 12 || dx < -12 || dy > 12 || dy < -12) continue;
    const d = Math.hypot(dx, dy), r = reach(L[i + 2]) * mild(L[i]);
    if (d < r && rng() < 0.5 * (1 - d / r) + 0.1) return { e: L[i], x: q.x, y: q.y };
  }
  return null;
}
// Un animal grande o una persona, dormidos. Devuelve quién lo despertó.
export function wokenBy(ctx, e, walls = false) {
  const { w, tick, rng, grid } = ctx; if ((tick + e) % EVERY) return null;
  const b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), id = w.get(e, 'Species').id, p = w.get(e, 'Position'), sp = SPECIES[id];
  const k = (0.5 + 0.6 * (n.sleep ?? 1)) * (sp.deep && n.hunger > 0.75 ? 0.6 : 1) * (walls ? WALL : 1) * used(b, tick);
  const by = rouse(w, p.x, p.y, tick, rng, e, r => hearRange(w, e, r) * k, o => (w.get(o, 'Species').id === id || liking(b, o, tick) > FOND || w.has(e, 'Pet') && w.has(o, 'Person') ? KIN : 1));
  if (by) { note(b, tick); count(grid, id === 'human' ? 'ruidoDespiertaGente' : 'ruidoDespierta'); }
  return by;
}
// Una criatura chica dormida en tierra o en un árbol. Queda despejada en su lugar (c.wk) hasta que le vuelve el sueño (world/vitals.js).
const LIGHT = new Set(['duck', 'owl', 'eagle', 'vulture', 'parrot', 'toucan', 'heron', 'sloth', 'anteater', 'monkey', 'jaguar', 'seal', 'leopard', 'penguin', 'polar', 'caiman', 'squirrel']);
export function noiseWakes(w, grid, c, tick, rng) {
  if (!LIGHT.has(c.k) || c.young) return null;
  const k = (0.5 + 0.6 * (c.vs ?? 1)) * used(c, tick);
  const by = rouse(w, c.x, c.y, tick, rng, c.e, r => hearC(c, r) * k * (c.z > 0.5 ? 0.7 : 1), o => (liking(c, o, tick) > FOND ? KIN : 1));
  if (!by) return null;
  note(c, tick); c.wk = true; c.look = { x: by.x, y: by.y, until: tick + 50 }; count(grid, 'ruidoDespiertaChica');
  return by;
}
