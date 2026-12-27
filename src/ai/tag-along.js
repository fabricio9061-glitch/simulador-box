// La cría que camina detrás de su madre sin ir atada a ella (cocodrilito que se muda, osito polar, cachorro de jaguar).
// Antes cada una tenía un lugar fijo al costado de la madre y lo corregía en cada paso: se movían las dos como una sola pieza.
// Ahora va por donde la madre pisó, a su propio paso y a la distancia que le gusta: se queda mirando algo, se atrasa, y cuando
// ve que la madre ya va lejos se apura. Cada una decide cuándo, según su carácter.
import { mindOfC } from '../world/critter-mind.js';

const trails = new WeakMap(), STEP = 0.3, LONG = 40;                     // por dónde pasó cada madre (no se guarda con la partida)
function trailOf(m) {
  let T = trails.get(m); if (!T) trails.set(m, T = [[m.x, m.y]]);
  const a = T[T.length - 1], d = Math.hypot(m.x - a[0], m.y - a[1]);
  if (d > 3) T.length = 0;                                               // la levantaron o la soltaron en otro lado
  if (d > STEP) { T.push([m.x, m.y]); if (T.length > LONG) T.shift(); }
  return T;
}
// El punto de la huella que queda a `keep` casillas de la madre, y para qué lado iba ahí.
function behind(m, keep) {
  const T = trailOf(m); let x = m.x, y = m.y, left = keep;
  for (let i = T.length - 1; i >= 0; i--) {
    const [px, py] = T[i], d = Math.hypot(px - x, py - y);
    if (d >= left) { const k = left / d; return [x + (px - x) * k, y + (py - y) * k, (x - px) / d, (y - py) / d]; }
    left -= d; x = px; y = py;
  }
  return [x, y, m.face ?? 1, 0];                                         // (hx, hy no sirve: en el jaguar es su casa)
}
// Adónde quiere ir ahora. go: false, se queda donde está (idle: se distrajo). v: su paso, para una madre que camina a `walk`.
export function tagAlong(o, m, tick, rng, walk, { swims = false, max = 0.06 } = {}) {
  const mi = mindOfC(o), q = o.ph ?? 0;
  o.keep ??= 0.7 + rng() * 0.9; if (rng() < 0.002) o.keep = 0.6 + rng() * 1.2;
  const [x, y, hx, hy] = behind(m, o.keep), off = 0.35 * Math.sin(tick / 190 + q * 5);
  const tx = x - hy * off, ty = y + hx * off, td = Math.hypot(tx - o.x, ty - o.y), d = Math.hypot(m.x - o.x, m.y - o.y);
  const v = Math.min(max, walk * (1.15 + mi.active * 0.4) + Math.max(0, td - 1.4) * 0.018);   // al paso, al trote, corriendo
  if (swims) return { go: true, tx, ty, td, d, v };                      // en el agua nadie se queda parado
  if (o.dawdle > tick) { if (d < 2.4 + mi.bold * 1.6 - mi.nervous * 0.6) return { go: false, idle: true, tx, ty, td, d, v }; o.dawdle = 0; o.tag = true; }
  else if (o.tag && d < 2.2 && rng() < 0.001 + mi.curious * 0.004) { o.dawdle = tick + 60 + Math.floor(rng() * 160); o.tag = false; }
  if (o.tag) { if (td < 0.22) { o.tag = false; o.slack = 0.45 + rng() * 1.1; } } else if (td > (o.slack ?? 0.6)) o.tag = true;
  return { go: !!o.tag, tx, ty, td, d, v };
}
