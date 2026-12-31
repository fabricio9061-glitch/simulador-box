// La puerta que se abre: mientras alguien entra o sale (Structure.openAt, ai/doorway.js), el hueco queda oscuro o con la luz de adentro, y la hoja se ve de canto contra el marco.
// Va encima del dibujo de la casa y debajo de la persona. Las bocas que están siempre abiertas (carpa, túnel, casa viva) no lo necesitan: doorOf les pone leaf 0.
import { TILE } from './terrain-render.js';
import { doorOf } from '../ai/doorway.js?v=791';
import { hourOf } from '../core/calendar.js';

const OPEN = 26, SWING = 4;                                                // cuánto queda abierta y cuánto tarda la hoja, en tics
export const ajar = (st, now) => { const u = now - (st.openAt ?? -1e9); return u < 0 || u > OPEN ? 0 : Math.min(1, u / SWING, (OPEN - u) / SWING); };
export function drawDoor(ctx, w, e, grid, cam) {
  const st = w.get(e, 'Structure'); if (st.openAt == null || st.char > 0.3) return; const now = (grid?.tickNow ?? 0) + (grid?.tickAlpha ?? 0), k = ajar(st, now); if (!k) return;
  const d = doorOf(w, e); if (!d?.leaf) return;
  const p = w.get(e, 'Position'), t = TILE * cam.z, S = t / d.px, W = Math.round(d.w * d.px), H = Math.round(d.h * d.px), x0 = cam.x + (p.x + d.x) * t - W / 2 * S, y1 = cam.y + (p.y + d.y) * t, wide = Math.max(1, Math.round(W * k)), hour = hourOf(now), warm = st.lit || hour < 6.5 || hour > 18.5;
  const cut = j => (!d.arch ? 0 : j < 1 ? Math.ceil(W * 0.28) : j < 2 ? Math.ceil(W * 0.14) : j < 4 && d.px === 32 ? 1 : 0);   // el arco se come las esquinas de arriba
  const from = d.leaf === 2 ? (W - wide) / 2 : W - wide;
  for (let j = 0; j < H; j++) {
    const c = cut(j), a = Math.max(from, c), b = Math.min(from + wide, W - c); if (b <= a) continue; const v = j / H;
    ctx.fillStyle = warm ? `rgb(${70 + 120 * v | 0},${38 + 72 * v | 0},${24 + 22 * v | 0})` : `rgb(${26 + 24 * v | 0},${18 + 17 * v | 0},${18 + 10 * v | 0})`; ctx.fillRect(x0 + a * S, y1 - (H - j) * S, (b - a) * S + 0.5, S + 0.5);
  }
  if (k > 0.5) {                                                           // la hoja de canto, abierta hacia afuera
    const u = d.px / 16, leaf = (x, s) => { ctx.fillStyle = '#5b3a24'; ctx.fillRect(x, y1 - (H - 2) * S, 2 * u * S, H * S); ctx.fillStyle = s > 0 ? '#a87447' : '#3d2618'; ctx.fillRect(x, y1 - (H - 2) * S, u * S, H * S); };
    leaf(x0 - 2 * u * S, 1); if (d.leaf === 2) leaf(x0 + W * S, -1);
  }
}
