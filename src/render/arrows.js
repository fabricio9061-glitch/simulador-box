// Las flechas (world/bow.js): volando, con su curva, y las que erraron, clavadas en el suelo. Se pintan píxel por píxel, a la misma medida que la gente.
import { TILE } from './terrain-render.js?v=661';

const WOOD = '#c79a5e', DARK = '#6b4522', TIP = '#c9ced8', FEATHER = '#f4f1ea';
// Una línea de píxeles de arte desde la punta hacia atrás. n: largo; buried: cuántos quedan bajo tierra.
function arrow(ctx, x, y, dx, dy, S, n, buried, lance) {
  for (let k = buried; k < n; k++) {
    const px = Math.round((x - dx * k * S) / S) * S, py = Math.round((y - dy * k * S) / S) * S;
    ctx.fillStyle = k === 0 || (lance && k < 3) ? TIP : !lance && k >= n - 2 ? FEATHER : k % 3 === 2 ? DARK : WOOD; ctx.fillRect(px, py, S, S);
    if (k === n - 1 && !lance) { ctx.fillRect(px + (Math.abs(dy) > 0.5 ? S : 0), py - (Math.abs(dy) > 0.5 ? 0 : S), S, S); }
  }
}
// El rayo de luz de los aliens (world/arena-kin.js): sale de las dos manos juntas y llega derecho, con chispas que corren por él.
function drawRays(ctx, grid, cam, now) {
  const t = TILE * cam.z, S = Math.max(1, t / 16);
  for (const r of grid.rays) {
    const x = cam.x + r.x0 * t, y = cam.y + r.y0 * t, ex = cam.x + r.x1 * t - x, ey = cam.y + r.y1 * t - y, n = Math.max(1, Math.round(Math.hypot(ex, ey) / S)), dot = (k, d, w, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round((x + ex * k / n) / S) * S, Math.round((y + ey * k / n) / S + d) * S, S, S * w); };
    for (let k = 0; k <= n; k++) { ctx.globalAlpha = 0.35; dot(k, -1, 3, r.color); ctx.globalAlpha = 1; dot(k, 0, 1, (k + Math.floor(now * 3)) % 5 < 2 ? '#ffffff' : r.color); }
    for (let i = 0; i < 4; i++) { const a = now * 1.7 + i * 1.6; ctx.fillStyle = i % 2 ? '#ffffff' : r.color; ctx.fillRect(Math.round((x + ex + Math.cos(a) * 3 * S) / S) * S, Math.round((y + ey + Math.sin(a) * 2.5 * S) / S) * S, S, S); }
  }
}
export function drawArrows(ctx, grid, cam, vw, vh, now, flying) {
  if (flying && grid.rays?.length) drawRays(ctx, grid, cam, now);
  if (!(grid.arrows?.length || grid.spears?.length) || cam.z < 1.2) return;
  const t = TILE * cam.z, S = t / 16;
  for (const a of [...grid.arrows ?? [], ...grid.spears ?? []]) {
    const lance = a.by != null;                                           // una lanza de caza (world/spear.js): más larga y sin plumas
    const u = (now - a.at) / a.T; if (u < 0 || flying !== u < 1) continue;
    const ex = a.x1 - a.x0, ey = a.y1 - a.y0, d = Math.hypot(ex, ey) || 1, up = d * 0.07;      // up: cuánto sube en el medio
    const at = v => [cam.x + (a.x0 + ex * v) * t, cam.y + (a.y0 + ey * v - Math.sin(Math.PI * v) * up) * t];
    if (flying) {
      const [x, y] = at(u), [px, py] = at(u - 0.05), l = Math.hypot(x - px, y - py) || 1;
      if (x > -20 && y > -20 && x < vw + 20 && y < vh + 20) arrow(ctx, x, y, (x - px) / l, (y - py) / l, S, lance ? 14 : 8, 0, lance);
    } else if (a.miss && now < a.until) {
      const x = cam.x + a.x1 * t, y = cam.y + a.y1 * t; if (x < -20 || y < -20 || x > vw + 20 || y > vh + 20) continue;
      ctx.fillStyle = 'rgba(30,24,20,0.25)'; ctx.fillRect(Math.round(x / S) * S - S, Math.round(y / S) * S, 3 * S, S);
      arrow(ctx, x, y + S, (ex < 0 ? -1 : 1) * 0.55, 0.83, S, lance ? 14 : 8, 2, lance);
    }
  }
}
