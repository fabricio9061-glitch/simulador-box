// Nadar como un ser de verdad: nadie da media vuelta en el lugar ni sale disparado de golpe. El rumbo (hx, hy) gira de a poco,
// la velocidad (sv) sube y baja con inercia y en las curvas cerradas se frena. Lo usan peces, renacuajos, tiburones, tortugas
// marinas y cocodrilos en el agua. Cómo se dobla el cuerpo al hacerlo: render/from-above.js.
const TAU = Math.PI * 2;
const wrap = a => a - Math.round(a / TAU) * TAU;
const lim = (v, m) => Math.max(-m, Math.min(m, v));

// Un tick hacia (tx, ty). v: velocidad de crucero; turn: cuánto puede girar por tick (radianes); wet(x, y): si ahí hay agua.
// Va siempre parejo, sin tirones ni paradas, y dobla en curvas suaves (como en las primeras versiones, que es como le gusta al dueño). true si llegó.
export function steer(c, tx, ty, v, { turn = 0.18, wet = null, near = 0 } = {}) {
  v *= c.sk ?? 1;                                                        // rengo, enfermo o viejo: más lento (ai/vitality.js)
  const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy);
  if (d <= Math.max(v * 1.5, near)) return true;
  const a0 = Math.atan2(c.hy ?? 0, c.hx ?? c.face ?? 1), e = wrap(Math.atan2(dy, dx) - a0);
  turn = Math.max(turn, Math.min(0.5, v * 2.2 / d));                     // de cerca dobla lo que haga falta: no da vueltas alrededor
  const a = a0 + lim(e * 0.35, turn), goal = v * (0.75 + 0.25 * Math.cos(e));   // en la curva afloja apenas
  c.sv = (c.sv ?? 0) + (goal - (c.sv ?? 0)) * 0.2;
  const nx = c.x + Math.cos(a) * c.sv, ny = c.y + Math.sin(a) * c.sv;
  if (wet && !wet(nx, ny)) {                                             // la orilla: se despega derecho hacia donde va, doblando más rápido
    const x = c.x + dx / d * c.sv, y = c.y + dy / d * c.sv;
    if (!wet(x, y)) return true;
    c.x = x; c.y = y; head(c, a0 + lim(e * 0.5, turn * 3));
    return false;
  }
  head(c, a); c.x = nx; c.y = ny;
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
// El cocodrilo y el tiburón: largos como un tronco, no pueden girar en el lugar. Dobla solo mientras avanza, en una curva de radio R casillas; si lo que
// busca queda adentro de esa curva, sigue de largo hasta poder doblar. Contra la orilla se despega de a poco hacia donde va.
export function logTo(c, tx, ty, v, R, wet) {
  v *= c.sk ?? 1;
  const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy);
  if (d <= Math.max(v * 1.5, 0.08)) return true;
  const a = Math.atan2(c.hy ?? 0, c.hx ?? c.face ?? 1), e = wrap(Math.atan2(dy, dx) - a), sd = e < 0 ? -1 : 1;
  const inside = Math.abs(e) > 0.15 && Math.hypot(dx + Math.sin(a) * sd * R, dy - Math.cos(a) * sd * R) < R * 0.98;   // el centro de la curva queda a su costado
  c.sv = (c.sv ?? 0) + (v - (c.sv ?? 0)) * 0.12;                         // parejo, también en la curva
  const to = a + (inside ? 0 : lim(e, c.sv / R)), nx = c.x + Math.cos(to) * c.sv, ny = c.y + Math.sin(to) * c.sv;
  if (wet(nx, ny)) { c.x = nx; c.y = ny; head(c, to); return false; }
  c.sv = Math.min(c.sv, v);
  c.x += dx / d * c.sv; c.y += dy / d * c.sv; head(c, a + lim(e, c.sv / R * 2.5));
  return false;
}
// Dejó de nadar (come, descansa): sigue de largo un poquito hasta frenarse.
export function coast(c, wet) {
  if (!(c.sv > 0.0008)) { c.sv = 0; return; }
  c.sv *= 0.89;
  const nx = c.x + (c.hx ?? 0) * c.sv, ny = c.y + (c.hy ?? 0) * c.sv;
  if (wet(nx, ny)) { c.x = nx; c.y = ny; } else c.sv = 0;
}
function head(c, a) {
  c.hx = Math.cos(a); c.hy = Math.sin(a);
  if (Math.abs(c.hx) > 0.2) c.face = c.hx > 0 ? 1 : -1;
}
