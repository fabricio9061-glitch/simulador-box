// Quién se da cuenta de la gran ola, y qué hace cada uno (el agua: wave.js; a quién alcanza: wave-hits.js). Como cuentan los que vieron maremotos:
// · Muchos animales se van antes de que llegue: sienten el temblor del suelo y ese ruido grave que la gente no oye. El elefante, siempre; los
//   demás, según lo nerviosos que son. El resto corre cuando la ve venir.
// · A la gente el mar que se retira le llama la atención: el curioso baja a mirar y a juntar los peces que quedaron, y ahí lo agarra. El precavido
//   desconfía y corre. El que ya vivió una (b.wave) sabe lo que es: corre y avisa, y casi todos le creen (así se salvó la isla de Simeulue en 2004).
// Lo que sabe cada uno dura lo que dura la ola (V.know); haberla vivido queda para siempre.
import { mindOf, remember } from '../ai/mind.js';
import { escapePath } from '../ai/pathfinding.js';
import { lifeStage } from '../entities/spawn.js';
import { floatText } from '../core/fx.js';
import { mindOfC } from './critter-mind.js';
import { REACH, OUT, FRONT, LONG, crestAt, mostAt, shoreOf, inland, tapOf, levelAt } from './wave.js';

const EARLY = { elephant: 1, dog: 0.85, cat: 0.8, cow: 0.6, goat: 0.8, deer: 0.8, moose: 0.7, unicorn: 0.9, rabbit: 0.8, mouse: 0.8, wolf: 0.7 };   // cuántos se van antes de verla
const h = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const near = (V, p) => p.x > V.x0 && p.y > V.y0 && p.x < V.x0 + V.w && p.y < V.y0 + V.h;
export const knows = (grid, k) => grid.wave?.know.get(k) ?? null;
// ¿Está donde puede llegar el agua (con un margen), y todavía falta que pase?
export const inPath = (grid, x, y, more = 1.5) => { const V = grid.wave; return !!V && (grid.tickNow ?? 0) < V.until - 90 && mostAt(V, x, y) > -more; };
// ¿Se ve venir desde ahí? La cresta, a menos de see casillas.
function seesIt(V, p, tick, see) { const c = crestAt(tick - V.born), f = shoreOf(V, p.x, p.y); return c != null && f < 90 && f - c < see && f - c > -1 && tapOf(V, p.x, p.y) > 0.1; }

// Cada 5 ticks. Devuelve { warned } si alguien que ya vivió una avisó a otros.
export function waveMinds(w, grid, tick) {
  const V = grid.wave; if (!V || tick % 5) return null;
  const t = tick - V.born, K = V.know; let warned = 0;
  if (t > LONG - 110) return null;
  for (const e of w.query('Brain', 'Position', 'Species')) {
    const p = w.get(e, 'Position'); if (!near(V, p)) continue;
    const b = w.get(e, 'Brain'), k = K.get(e); if (k?.st === 'run' || w.get(e, 'Mover')?.washed || b.inDen) continue;
    const id = w.get(e, 'Species').id, m = mindOf(w, e), loud = crestAt(t) != null && seesIt(V, p, tick, 2.5), run = why => { K.set(e, { st: 'run', at: tick, why }); b.asleep = false; b.nextThink = tick + (e % 5); b.wave = tick; remember(b, 'danger', V.x, V.y, tick, 0.8, null); };
    if (id !== 'human') {
      if (t > 15 + h(e, 1) * 130 && !k && inPath(grid, p.x, p.y, 4)) { if (h(e, V.seed) < (b.wave && b.wave < V.born ? 0.95 : EARLY[id] ?? 0.4 + 0.35 * m.nervous)) { run('suelo'); continue; } K.set(e, { st: 'nada', at: tick }); }
      if (loud || (!b.asleep && seesIt(V, p, tick, 7))) run('ola');
      continue;
    }
    if (loud || (!b.asleep && !b.inside && seesIt(V, p, tick, 5))) { run('ola'); continue; }   // la ve venir (o el rugido lo despierta): ya no hay nada que pensar
    if (k || b.asleep || b.inside || t < 25 + h(e, 2) * 45 || !(Math.abs(shoreOf(V, p.x, p.y)) < 9)) continue;
    const lived = b.wave && b.wave < V.born, old = lifeStage(w, e) === 'old';   // ve que el mar se va: qué piensa
    if (lived || h(e, V.seed + 3) < 0.12 + 0.45 * m.nervous + (old ? 0.2 : 0) - 0.2 * m.curious) {
      run(lived ? 'vivió' : 'raro'); floatText(p.x, p.y - 1.2, lived ? '¡El mar se va! ¡Corran, viene la ola!' : '¿Por qué se va el mar? ¡Vámonos!', '#f4e6c8', 'people');
      for (const o of w.query('Person', 'Brain', 'Position')) {            // avisa: al que ya vivió una le creen casi todos
        const q = w.get(o, 'Position'), B = w.get(o, 'Brain'); if (o === e || K.get(o)?.st === 'run' || Math.hypot(q.x - p.x, q.y - p.y) > (lived ? 9 : 5)) continue;
        if (h(o, V.seed + 5) > (lived ? 0.9 : 0.35 + 0.3 * mindOf(w, o).social)) continue;
        K.set(o, { st: 'run', at: tick, why: 'aviso', by: e }); B.asleep = B.inside = false; B.nextThink = tick + 2; B.wave = tick; if (lived) warned++;
      }
    } else K.set(e, { st: h(e, V.seed + 4) < 0.35 + 0.5 * m.curious ? 'look' : 'nada', at: tick });
  }
  for (const c of grid.critters ?? []) {
    if (c.gone || c.away || !c.mi || !near(V, c)) continue; const key = c.e ?? c; if (K.get(key)) continue;
    if (t > 15 + h(c.e ?? 1, 1) * 130 && h(c.e ?? 1, V.seed) < 0.4 + 0.4 * mindOfC(c).nervous && !SWIMS.has(c.k)) K.set(key, { st: 'run', at: tick, why: 'suelo' });
    else if (seesIt(V, c, tick, 6)) K.set(key, { st: 'run', at: tick, why: 'ola' });
  }
  return warned ? { warned } : null;
}

// ---- la gente y los animales grandes: usan la tarea de escapar (FleeFire) ----
export const waveFlee = (grid, e, p) => !!grid.wave && grid.wave.know.get(e)?.st === 'run' && inPath(grid, p.x, p.y);
export function waveWay(grid, e, x, y, gates) {
  const V = grid.wave;
  return escapePath(grid, x, y, (X, Y) => { const m = mostAt(V, X + 0.5, Y + 0.5); return shoreOf(V, X + 0.5, Y + 0.5) < 0 && shoreOf(V, X + 0.5, Y + 0.5) > -90 ? -REACH - 4 : Math.min(3, -m); }, { gates, maxNodes: 2600, want: 2.2 });
}
// El curioso baja a mirar el fondo del mar (ai/jobs/wave-jobs.js).
export function waveScores(ctx, e, o) {
  const V = ctx.grid.wave; if (!V || o.FleeFire > 0 || o.Flee > 0 || o.Defend > 0 || o.Rescue > 0) return;
  const t = ctx.tick - V.born, b = ctx.w.get(e, 'Brain'); if (V.know.get(e)?.st !== 'look' || t > FRONT || b.asleep || b.inside) return;
  o.SeeSeabed = 1.6;
}

// ---- las criaturas chicas ----
const SWIMS = new Set(['kraken', 'pfish', 'tadpole', 'shark', 'orca', 'whale', 'krill', 'coral', 'urchin', 'clam', 'axolotl', 'octopus', 'seaotter', 'seal', 'leopard', 'turtle', 'penguin', 'stranded', 'ring', 'fish']);
const PACE = { jaguar: 0.13, monkey: 0.11, tortoise: 0.012, anteater: 0.07, frog: 0.07, scorpion: 0.045, chameleon: 0.02, lizard: 0.08, fairy: 0.1, squirrel: 0.09, hedgehog: 0.055, mole: 0.04, crab: 0.06, sloth: 0.012, caiman: 0.05, polar: 0.1 };
export function waveRun(grid, c, tick) {
  const V = grid.wave; if (!V || !PACE[c.k] || V.know.get(c.e ?? c)?.st !== 'run' || !inPath(grid, c.x, c.y)) return false;
  if (c.s === 'hib' || c.s === 'hole' || c.s === 'under' || c.s === 'carried' || (c.young && c.mom && !c.mom.gone && c.k !== 'jaguar') || ((c.z ?? 0) > 0.6 && (c.k === 'monkey' || c.k === 'sloth' || c.k === 'chameleon'))) return false;   // el que está arriba de un árbol se queda arriba
  const [dx, dy] = inland(V, c.x, c.y), v = PACE[c.k];
  c.look = { x: V.x, y: V.y, until: tick + 40 }; if (c.scareAt == null || tick - c.scareAt > 60) { c.scareAt = tick; c.scareK = 'scare'; }
  for (const a of [0, 0.6, -0.6, 1.2, -1.2, 1.6, -1.6]) {
    const x = dx * Math.cos(a) - dy * Math.sin(a), y = dx * Math.sin(a) + dy * Math.cos(a);
    if ((x || y) && grid.passable(Math.floor(c.x + x * 0.8), Math.floor(c.y + y * 0.8), false)) { c.x += x * v; c.y += y * v; c.hx = x; c.hy = y; if (Math.abs(x) > 0.2) c.face = x > 0 ? 1 : -1; c.tx = c.x; c.ty = c.y; c.pose = null; return true; }
  }
  return true;
}

// Lo que piensa, para la ficha. '' si nada.
export function waveThought(w, grid, e, tick, fem) {
  const V = grid.wave, k = V?.know.get(e), b = w.get(e, 'Brain');
  if (V && w.get(e, 'Mover')?.washed) return '¡No hago pie! ¡Me lleva!';
  if (!w.has(e, 'Person') || !k) return '';
  if (k.st === 'look') return 'El mar se fue. Nunca vi el fondo así, lleno de peces.';
  if (k.st === 'run' && b.job?.type === 'FleeFire') return { vivió: 'Esto ya lo viví: cuando el mar se va, vuelve con todo.', raro: 'El mar no se va así porque sí. Mejor me alejo.', aviso: 'Me avisaron que viene una ola. Corro para arriba.', ola: '¡Viene el mar! ¡Para arriba, ya!' }[k.why] ?? '';
  return '';
}
