// La soga de un prisionero: de sus manos a las de quien lo lleva, o al poste donde quedó atado (world/captive.js). Se dibuja con sus puntos, colgando por el peso.
import { TILE } from './terrain-render.js?v=891';
import { drawTow } from './ice-camp.js?v=891';

// cx, by: dónde apoya los pies en la pantalla; S: cuánto mide un punto del dibujo.
export function drawBonds(ctx, w, cam, p, C, cx, by, S) {
  const T = TILE * cam.z, R = (x, y, a, b, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.ceil(a), Math.ceil(b)); };
  if (C.phase === 'led') { const q = w.get(C.by, 'Position'); if (q && Math.hypot(q.x - p.x, q.y - p.y) < 4) drawTow(ctx, cx + (p.face ?? 1) * 3 * S, by - 0.5 * T, cam.x + q.x * T, by + (q.y - p.y) * T - 0.5 * T, S); return; }
  if (!C.post || !C.spot) return;
  const X = cam.x + (C.spot[0] + 0.5) * T + 0.42 * T, foot = by + (C.spot[1] + 0.5 - p.y) * T - 0.18 * T, H = 22 * S, W = 4 * S;
  if (Math.hypot(C.spot[0] + 0.5 - p.x, C.spot[1] + 0.5 - p.y) > 1.5) return;
  R(X - 2 * S, foot - S, W + 4 * S, 2 * S, 'rgba(0,0,0,.22)'); R(X - S, foot - S, W + 2 * S, S, '#5a4028');      // la tierra removida al pie
  R(X, foot - H, W, H, '#7a5434'); R(X, foot - H, S, H, '#a3764a'); R(X + W - S, foot - H, S, H, '#4a3020'); R(X, foot - H, W, S, '#c79a66');
  R(X + 2 * S, foot - H * 0.7, S, 3 * S, '#5a3c24'); R(X - S / 2, foot - H * 0.55, W + S, S * 2, '#a07f4a'); R(X - S / 2, foot - H * 0.55, W + S, S, '#d9bd84');
  drawTow(ctx, cx + S, by - 0.45 * T, X, foot - H * 0.5, S);
}
