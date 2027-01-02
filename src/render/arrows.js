// Las flechas (world/bow.js): volando, con su curva, y las que erraron, clavadas en el suelo. Se pintan píxel por píxel, a la misma medida que la gente.
import { TILE } from './terrain-render.js?v=908';
import { drawFloats, drawTree } from './floats.js?v=908';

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
// La piedra que tira Pie Grande (ai/bigfoot.js): vuela en arco, gira, y queda un momento en el suelo.
function drawTossed(ctx, grid, cam, vw, vh, now, flying) {
  const t = TILE * cam.z, S = t / 16;
  for (const a of grid.tossed) {
    const u = (now - a.at) / a.T; if (u < 0 || now > a.at + a.T + 260 || flying !== u < 1) continue;
    const v = Math.min(1, u), d = Math.hypot(a.x1 - a.x0, a.y1 - a.y0), x = cam.x + (a.x0 + (a.x1 - a.x0) * v) * t, gy = a.y0 + (a.y1 - a.y0) * v, y = cam.y + (gy - Math.sin(Math.PI * v) * (0.6 + d * 0.16)) * t;
    if (x < -20 || y < -20 || x > vw + 20 || y > vh + 20) continue;
    if (a.tree) { drawTree(ctx, x, flying ? y : y + 2 * S, S, flying ? now * 0.35 : 1.45, !flying); continue; }
    if (a.big) { boulder(ctx, x, y, S, flying ? now : a.x1 * 7, flying); continue; }
    if (a.small) { const X = Math.round(x / S) * S, Y = Math.round(y / S) * S; ctx.fillStyle = '#5f5d60'; ctx.fillRect(X - S, Y - S, 2 * S, 2 * S); ctx.fillStyle = '#b8b4ae'; ctx.fillRect(X - S, Y - S, S, S); continue; }   // la de un cazador: entra en la mano
    const X = Math.round(x / S) * S, Y = Math.round(y / S) * S, k = Math.floor(now / 2) % 2 && flying ? 1 : 0;
    if (!flying) { ctx.fillStyle = 'rgba(30,24,20,0.28)'; ctx.fillRect(X - 2 * S, Y + S, 5 * S, S); }
    ctx.fillStyle = '#5f5d60'; ctx.fillRect(X - (2 - k) * S, Y - S, 4 * S, (3 - k) * S); ctx.fillRect(X - S, Y - 2 * S, 2 * S, 4 * S);
    ctx.fillStyle = '#8d8a86'; ctx.fillRect(X - S, Y - S, 2 * S, 2 * S); ctx.fillStyle = '#b8b4ae'; ctx.fillRect(X - S, Y - 2 * S + k * S, S, S);
  }
}
// La del Engendro (ai/engendro.js): más grande que una persona sentada.
function boulder(ctx, x, y, S, turn, flying) {
  const X = Math.round(x / S), Y = Math.round(y / S) - (flying ? 0 : 3), s = Math.floor(turn / 2) & 3, r = 5;
  if (!flying) { ctx.fillStyle = 'rgba(30,24,20,0.28)'; ctx.fillRect((X - 6) * S, (Y + 4) * S, 13 * S, 2 * S); }
  for (let v = -r; v <= r; v++) for (let u = -r - 1; u <= r + 1; u++) {
    const d = (u / (r + 0.9)) ** 2 + (v / (r + 0.2)) ** 2 + ((u * 3 + v * 5 + s) % 4 === 0 ? 0.12 : 0); if (d > 1) continue;
    const l = -u * 0.5 - v; ctx.fillStyle = d > 0.78 && l < 1 ? '#4f4d52' : l > 3.6 ? '#b8b4ae' : l > 0.6 ? '#9a9691' : l > -2.6 ? '#7c7a78' : '#5f5d60'; const px = Math.round((X + u) * S), py = Math.round((Y + v) * S); ctx.fillRect(px, py, Math.round((X + u + 1) * S) - px, Math.round((Y + v + 1) * S) - py);
  }
}
export function drawArrows(ctx, grid, cam, vw, vh, now, flying) {
  if (flying && grid.rays?.length) drawRays(ctx, grid, cam, now);
  if (grid.floats?.length) drawFloats(ctx, grid, cam, vw, vh, now, flying, boulder);
  if (grid.tossed?.length && cam.z >= 1.2) drawTossed(ctx, grid, cam, vw, vh, now, flying);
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
