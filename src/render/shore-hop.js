// El paso del agua al hielo (o a la orilla) y al revés, de focas, pingüinos y osos polares: un salto que se ve. Es solo dibujo.
// La isla de hielo se dibuja redondeada y con una pared que da al sur (ice-isle.js), así que tapa parte de las casillas de mar que la rodean. El que
// nadaba ahí quedaba abajo del hielo: parecía que desaparecía al entrar y al salir. Acá se decide según lo que SE VE: si está arriba o nadando,
// se lo corre hasta el borde dibujado, y cada cambio es un salto de un lugar al otro.
import { burst } from '../core/fx.js';
import { isleTile } from '../world/ice-isle.js';
import { onIce } from '../world/icebergs.js?v=923';
import { iceSeen } from './ice-isle.js?v=923';

export const HOPS = { penguin: [7, 0.5], seal: [7, 0.2], leopard: [8, 0.2], polar: [8, 0.28] };   // cuántos ticks dura y qué tan alto es
const SWIM = new Set(['swim', 'chase', 'hunt']), REACH = 1.3, STEP = 0.125, DIRS = [];
for (let k = 0; k < 16; k++) DIRS.push([Math.cos(k / 16 * Math.PI * 2), Math.sin(k / 16 * Math.PI * 2)]);

// Lo que hay que correrlo para que el dibujo tenga abajo lo que corresponde (want: 1 hielo, 0 agua). El punto más cercano.
function shiftTo(map, x, y, want) {
  if (iceSeen(map, x, y) === want) return null;
  for (let r = STEP; r <= REACH; r += STEP) for (const [a, b] of DIRS) if (iceSeen(map, x + a * r, y + b * r) === want) return [a * (r + 0.06), b * (r + 0.06)];
  return null;
}
// Dónde y cómo se lo dibuja ahora. { on: arriba (parado) o nadando, x, y: el lugar, z: lo alto del salto, lean: cuánto se inclina, hop }
export function footing(grid, c, x, y, now) {
  const F = c._foot ??= {}, { map } = grid; if (F.now === now && F.at === x + y * 999) return F;
  const X = Math.floor(x), Y = Math.floor(y), i = Y * grid.w + X, wet = !!grid.lakeWet?.[i] && (grid.lakeId?.[i] ?? -1) >= 0, see = iceSeen(map, x, y);
  // En una casilla de mar que el dibujo tapa: sigue arriba si venía de arriba, y sube recién si va derecho a la tierra de al lado. Y nunca cambia dos
  // veces seguidas: si no, el que nada pegado al borde entraría y saldría sin parar.
  const berg = !c.under && onIce(grid, x, y), ahead = Math.floor(y + (c.hy ?? 0) * 0.8) * grid.w + Math.floor(x + (c.hx ?? 0) * 0.8);
  let on = !c.under && (berg || !wet || (see > 0 && !SWIM.has(c.s) && (!!F.on || (see === 1 && isleTile(map, ahead)))));
  if (F.now != null && on !== F.on && now - (F.since ?? -99) < 14 && !berg && !c.under && !c.aloft && (see || F.on)) on = F.on; else if (on !== F.on) F.since = now;
  const fix = !berg && !c.under && (see || isleTile(map, i)) ? shiftTo(map, x, y, on ? 1 : 0) : null, gx = fix?.[0] ?? 0, gy = fix?.[1] ?? 0;
  const late = F.now == null || c.aloft || c.under || now - F.now > 6 || now < F.now || Math.hypot(x + gx - F.x, y + gy - F.y) > 2.5;   // recién se lo ve: sin salto
  if (late) { F.sx = gx; F.sy = gy; F.t0 = null; } else {
    if (on !== F.on) { F.t0 = now; F.fx = F.x; F.fy = F.y; if (on) burst(F.x, F.y, 'splash'); }
    const e = 1 - Math.exp(-(now - F.now) / 2.5); F.sx += (gx - F.sx) * e; F.sy += (gy - F.sy) * e;
  }
  F.on = on; F.now = now; F.at = x + y * 999; F.x = x + F.sx; F.y = y + F.sy; F.z = 0; F.lean = 0; F.hop = false;
  if (F.t0 != null) {
    const [n, high] = HOPS[c.k], u = (now - F.t0) / n;
    if (u >= 1) { F.t0 = null; if (!on) burst(x + gx, y + gy, 'splash'); F.sx = gx; F.sy = gy; F.x = x + gx; F.y = y + gy; }
    else { F.hop = true; F.x = F.fx + (x + gx - F.fx) * u; F.y = F.fy + (y + gy - F.fy) * u; F.z = Math.sin(u * Math.PI) * high; F.lean = on ? 0.8 * (1 - u) ** 2 : 1.7 * u * u; }   // sale con la cabeza adelante y cae parado; entra de cabeza
  }
  return F;
}
