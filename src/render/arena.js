// El color de cada bando, en el suelo a los pies de los que pelean (world/arena.js). Va antes que los seres, así nadie queda tapado.
import { TILE } from './terrain-render.js?v=528';
import { HD_Z, pxOval } from './hd.js';
import { bodyNow } from './entity-render.js?v=528';
import { owns } from './pointed.js?v=528';
import { SIDES } from '../world/arena.js?v=528';

const FEET = 0.35;                                                         // los grandes se dibujan con los pies un poco más abajo que su punto
export function drawSides(ctx, w, grid, cam, vw, vh, alpha) {
  const t = TILE * cam.z, P = cam.z < HD_Z ? Math.max(1, t / 16) : t / 32;
  for (const f of grid.arena.list) {
    if (f.dead) continue;
    const c = f.c, q = c ? [c.rx ?? c.x, c.ry ?? c.y] : bodyNow(w, f.e, alpha); if (!q || (c ? c.aloft : w.get(f.e, 'Mover')?.aloft)) continue;
    const x = cam.x + q[0] * t, y = cam.y + (q[1] + (c ? 0 : FEET)) * t; if (x < -60 || y < -60 || x > vw + 60 || y > vh + 60) continue;
    owns(c ? 'critter' : 'e', c ?? f.e);
    const rx = Math.max(0.2, f.a * 0.95) * t, ry = Math.max(0.09, f.b * 0.8) * t; ctx.fillStyle = SIDES[f.side].color;
    ctx.globalAlpha = f.flee ? 0.12 : 0.32; pxOval(ctx, x, y, rx, ry, P); ctx.globalAlpha = f.flee ? 0.35 : 0.95; pxOval(ctx, x, y, rx, ry, P, false);
  }
  owns(null); ctx.globalAlpha = 1;
}
