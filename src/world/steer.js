// Nadar como un ser de verdad: nadie da media vuelta en el lugar ni sale disparado de golpe. El rumbo (hx, hy) gira de a poco,
// la velocidad (sv) sube y baja con inercia y en las curvas cerradas se frena. Lo usan peces, renacuajos, tiburones, tortugas
// marinas y cocodrilos en el agua. Cómo se dobla el cuerpo al hacerlo: render/from-above.js.
const TAU = Math.PI * 2;
const wrap = a => a - Math.round(a / TAU) * TAU;
const lim = (v, m) => Math.max(-m, Math.min(m, v));

// Un tick hacia (tx, ty). v: velocidad de crucero; turn: cuánto puede girar por tick (radianes); wet(x, y): si ahí hay agua.
// pulse: avanza a impulsos, como los peces cuando pasean: dos o tres coletazos (c.kick) y se deja ir, y nunca en línea recta. true si llegó.
export function steer(c, tx, ty, v, { turn = 0.18, wet = null, pulse = false, near = 0 } = {}) {
  v *= c.sk ?? 1;                                                        // rengo, enfermo o viejo: más lento (ai/vitality.js)
  const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy);
  if (d <= Math.max(v * 1.5, near)) return true;
  let a = Math.atan2(c.hy ?? 0, c.hx ?? c.face ?? 1);
  if (pulse) c.sw = (c.sw ?? Math.floor((c.ph ?? 0) * 9)) + 1;
  const bow = pulse && d > 0.5 ? Math.sin(c.sw * 0.07 + (c.ph ?? 0) * 5) * 0.35 : 0;   // el camino, un poco curvo
  const e = wrap(Math.atan2(dy, dx) + bow - a);
  if (d < v / turn * 2.5) turn *= 1.8;                                   // ya casi está encima: dobla más cerrado, no da vueltas alrededor
  a += lim(e * 0.6, turn);
  let goal = v * (0.3 + 0.7 * Math.max(0, Math.cos(e))) * Math.min(1, 0.4 + d / (v * 16));   // despacio en la curva y al llegar
  c.kick = 1;
  if (pulse) { const T = 15 + Math.floor((c.ph ?? 0) * 11 % 9), n = Math.floor(c.sw / T), k = c.sw % T; c.kick = k < T * (0.3 + (n * 7 % 5) * 0.04) || Math.abs(e) > 0.6 ? 1 : 0; goal *= c.kick ? 2 : 0.4; }   // cada envión dura distinto; para doblar también colea
  c.sv = (c.sv ?? 0) + (goal - (c.sv ?? 0)) * (goal > (c.sv ?? 0) ? 0.35 : pulse ? 0.11 : 0.2);   // arranca con el coletazo y se frena de a poco, con el agua
  const nx = c.x + Math.cos(a) * c.sv, ny = c.y + Math.sin(a) * c.sv;
  head(c, a);
  if (wet && !wet(nx, ny)) { c.sv *= 0.5; return Math.abs(e) < 0.15; }   // la orilla: gira en el lugar; si ya apuntaba ahí, no hay paso
  c.x = nx; c.y = ny;
  return false;
}
// Los grandes: si la curva los saca del agua, van derecho (la costa la decide quien los mueve).
export function glideTo(c, tx, ty, v, turn, wet) {
  const x = c.x, y = c.y, hx = c.hx, hy = c.hy;
  if (steer(c, tx, ty, v, { turn })) return true;
  if (wet(c.x, c.y)) return false;
  const dx = tx - x, dy = ty - y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, v * (c.sk ?? 1) / d);
  c.x = x + dx * k; c.y = y + dy * k;
  const a = Math.atan2(hy ?? 0, hx ?? c.face ?? 1); head(c, a + lim(wrap(Math.atan2(dy, dx) - a), turn * 2));
  return false;
}
// El cocodrilo: largo como un tronco, no puede girar en el lugar. Dobla solo mientras avanza, en una curva de radio R casillas; si lo que
// busca queda adentro de esa curva, sigue de largo hasta poder doblar. Contra la orilla se despega de a poco hacia donde va.
export function logTo(c, tx, ty, v, R, wet) {
  v *= c.sk ?? 1;
  const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy);
  if (d <= Math.max(v * 1.5, 0.08)) { c.sv = 0; return true; }
  const a = Math.atan2(c.hy ?? 0, c.hx ?? c.face ?? 1), e = wrap(Math.atan2(dy, dx) - a), sd = e < 0 ? -1 : 1;
  const inside = Math.abs(e) > 0.15 && Math.hypot(dx + Math.sin(a) * sd * R, dy - Math.cos(a) * sd * R) < R * 0.98;   // el centro de la curva queda a su costado
  const goal = v * (Math.abs(e) > 0.4 ? 1.5 : 1);                        // para doblar empuja más con la cola
  c.sv = (c.sv ?? 0) + (goal - (c.sv ?? 0)) * (goal > (c.sv ?? 0) ? 0.25 : 0.12);
  const to = a + (inside ? 0 : lim(e, c.sv / R)), nx = c.x + Math.cos(to) * c.sv, ny = c.y + Math.sin(to) * c.sv;
  if (wet(nx, ny)) { c.x = nx; c.y = ny; head(c, to); return false; }
  c.sv = Math.min(c.sv, v);
  c.x += dx / d * c.sv; c.y += dy / d * c.sv; head(c, a + lim(e, c.sv / R * 2.5));
  return false;
}
// Dejó de nadar (come, descansa): sigue de largo un poquito hasta frenarse.
export function coast(c, wet) {
  c.kick = 0;
  if (!(c.sv > 0.0008)) { c.sv = 0; return; }
  c.sv *= 0.89;
  const nx = c.x + (c.hx ?? 0) * c.sv, ny = c.y + (c.hy ?? 0) * c.sv;
  if (wet(nx, ny)) { c.x = nx; c.y = ny; } else c.sv = 0;
}
function head(c, a) {
  c.hx = Math.cos(a); c.hy = Math.sin(a);
  if (Math.abs(c.hx) > 0.2) c.face = c.hx > 0 ? 1 : -1;
}
