// La tripulación de la nave nodriza y de los platillos que se caen (ship-harm.js): antes del choque se tiran, y bajan despacio envueltos en su luz.
// Son aliens como los del menú Vida (alien-folk.js): tienen su nombre, su vida y su carácter, que es el del piloto que manejaba (C.m).
// Adónde bajan lo elige cada uno: tierra firme, lejos de donde va a chocar cada nave. Si no hay tierra cerca, caen al agua y nadan.
// Ya en el suelo se quedan a vivir en la isla: levantan su pueblo, o se suman al de aliens que haya cerca. La próxima nave trae a otro piloto.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { mindOf, remember } from '../ai/mind.js';
import { burst, floatText } from '../core/fx.js';
import { feel } from './feelings.js';
import { holder, placeOf, rise } from './powers.js?v=666';

const HANDS = { madre: 3, plato: 1 }, BLAST = { madre: 5.8, plato: 2.6 };   // cuántos van en cada una, y hasta dónde llega el choque (bombs.js)
const SINK = 0.14, G = 0.05;                                            // cómo baja el que está en el aire con soft (powers.js)

// Un lugar de tierra firme donde bajar, lejos de los choques y de los que ya eligieron (out).
function clear(grid, falls, rng, X, Y, out = []) {
  let best = null, bs = Infinity;
  for (let k = 0; k < 60; k++) {
    const a = rng() * 6.283, R = 2 + rng() * 11, x = Math.floor(X + Math.cos(a) * R), y = Math.floor(Y + Math.sin(a) * R * 0.8); if (x < 3 || y < 3 || x > grid.w - 4 || y > grid.h - 4) continue;
    let s = R * 0.5 + (grid.passable(x, y) ? 0 : 30);
    for (const f of falls) s += Math.max(0, BLAST[f.C.kind] + 1.6 - Math.hypot(f.x - x, f.y - y)) * 9;
    for (const o of out) if (Math.hypot(o.tx - x, o.ty - y) < 1.5) s += 6;
    if (s < bs) { bs = s; best = [x, y]; }
  }
  return best;
}
// Cuántos ticks tarda en bajar despacio desde z.
function sinks(z, v) { let T = 0; for (; z > 0 && T < 400; T++) { v = Math.max(v - G, -SINK); z += v; } return T; }
// Al que la nave tenía y soltó al caerse: lo que le queda de luz lo aparta del choque. Si estaba muy abajo, primero lo sube un poco.
export function waft(w, grid, o, falls, rng) {
  const A = holder(w, o)?.aloft, p = placeOf(w, o), to = A && clear(grid, falls, rng, p.x, p.y); if (!to) return;
  const dx = to[0] + 0.5 - p.x, dy = to[1] + 0.5 - p.y, d = Math.hypot(dx, dy); let vz = 0, T = sinks(A.z, vz); while (d / T > 0.25 && vz < 1.2) T = sinks(A.z, vz += 0.05);
  Object.assign(A, { vx: dx / T, vy: dy / T, vz, soft: true, glow: true });
}
// falls: las naves que se caen, [{ C, x, y }] con el lugar del choque. Devuelve a los que se tiran: { m, x, y, z, tx, ty, wait }.
export function bail(grid, falls, rng) {
  const out = [];
  for (const { C, late = 0 } of falls) for (let i = 0; i < HANDS[C.kind]; i++) {
    const best = clear(grid, falls, rng, C.x, C.y, out);
    if (best) out.push({ kind: C.kind, m: i ? null : { bold: C.m.bold, curious: C.m.curious }, x: C.x + (rng() - 0.5) * (C.kind === 'madre' ? 5 : 0.8), y: C.y, z: C.z + 0.3, tx: best[0], ty: best[1], wait: late + i * 5 });
  }
  return out;
}
// Ya es un ser de este mundo (lo puso main.js en su lugar de llegada): se lo pone en el aire, al costado de la nave.
export function jump(w, grid, e, o, rng, tick) {
  const p = w.get(e, 'Position'), b = w.get(e, 'Brain'), m = mindOf(w, e), vz = 0.12 + rng() * 0.1;
  if (o.m) Object.assign(m, { bold: Math.max(0.03, Math.min(0.97, o.m.bold)), curious: Math.max(0.03, Math.min(0.97, o.m.curious)) });
  const T = sinks(o.z, vz), gx = p.x, gy = p.y; p.x = o.x; p.y = o.y; w.get(e, 'Mover').aloft = null;
  rise(w, grid, { e }, { by: null, soft: true, glow: true, z: o.z, lz: o.z, vx: (gx - o.x) / T, vy: (gy - o.y) / T, vz });
  b.fell = tick; b.label = 'Saltó de la nave: baja con su luz'; b.sawStar = null;
  remember(b, 'danger', o.x, o.y, tick, 0.6); feel(w, e, 'miedo', 'se cayó su nave', tick, 500); floatText(o.x, o.y - o.z - 0.6, '¡Uuuí!'); burst(o.x, o.y - o.z, 'spark', rng);
}
// Lo que piensa el que se quedó acá: tres días.
export function stranded(w, e, tick) {
  const b = w.get(e, 'Brain'), t = b?.fell; if (t == null || tick < t || tick - t > TPD * 3) return '';
  if (w.get(e, 'Mover')?.aloft) return 'Mi luz me aguanta. Que me aguante hasta abajo.';
  if (tick - t < 700) return '¡Mi nave! ¿Están todos bien?';
  if (Math.floor(tick / 400 + e) % 3) return '';                         // de a ratos
  const m = mindOf(w, e); return m.curious > 0.6 ? 'Siempre quise verlo de cerca. No así, pero bueno.' : m.nervous > 0.6 ? 'Desde arriba parecía más chico. Y más tranquilo.' : m.bold > 0.6 ? 'No hay nave, no hay vuelta. A empezar.' : 'Miro para arriba y no viene nadie.';
}
