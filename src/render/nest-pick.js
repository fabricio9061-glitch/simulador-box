// Tocar y marcar un nido de ave o de pingüino (v457): dónde se ve cada uno y su borde amarillo.
// Lo tocado queda como { k: 'nest', s, x, y }; s es lo que pide nestFolk (world/dwellers.js) para decir quiénes viven ahí.
import { TILE } from './terrain-render.js?v=890';
import { nestsNow, nestPic } from './bird-nests.js?v=890';
import { nestMid } from './critters.js?v=890';
import { rimOf } from './pick-rim.js';

const keyOf = (grid, n) => (n[0] === 'swallow' ? { kind: 'swallow', j: n[7] } : { kind: n[0], home: n[6] });
export function nestSeen(grid, wx, wy, r) {
  let best = null, bd = r;
  for (const n of nestsNow(grid, nestMid)) { const d = Math.hypot(n[1] - wx, (n[2] - wy) * 1.3); if (d < bd) { bd = d; best = { k: 'nest', s: keyOf(grid, n), x: n[1], y: n[2] }; } }
  for (const n of grid.critterState?.penguinNests ?? []) { const d = Math.hypot(n.x - wx, n.y - 0.05 - wy); if (n.st > 0 && d < bd) { bd = d; best = { k: 'nest', s: { kind: 'penguin', id: n.id }, x: n.x, y: n.y }; } }
  return best;
}
export function drawNestPick(ctx, grid, cam, { s, x, y }) {
  const t = TILE * cam.z;
  if (s.kind === 'penguin') {                                             // el redondel de piedritas, por afuera
    const k = t / 16 * 0.62, p = Math.max(1, Math.round(k * 1.2)), X = cam.x + x * t, Y = cam.y + y * t - k; ctx.fillStyle = '#f2c94c';
    for (let j = 0; j < 44; j++) { const a = j / 44 * Math.PI * 2; ctx.fillRect(Math.round(X + Math.cos(a) * 13 * k), Math.round(Y + Math.sin(a) * 7 * k), p, p); }
    return;
  }
  const n = nestsNow(grid, nestMid).find(n => n[1] === x && n[2] === y); if (!n) return;
  const a = nestPic(n), r = rimOf(a.img).c, S = t / 32;
  ctx.drawImage(r, Math.round(cam.x + x * t - (a.ax + 1) * S), Math.round(cam.y + y * t - (a.ay + 1) * S), Math.ceil(r.width * S), Math.ceil(r.height * S));
}
