// La osera: el lomo que se levanta, la boca y la tierra que sacaron son el mismo suelo (den en diggings.js). Acá va lo que se mueve: el
// aliento y las "z" de los que duermen adentro, y el borde amarillo de la elegida.
import { coldAt } from '../world/frost.js';
import { TILE } from './terrain-render.js?v=667';
import { digOf } from './ground.js?v=667';
import { drawDigPick } from './diggings.js?v=667';
import { BODY } from './hd.js';

// who: { zz: cuántos duermen adentro, dig: si hay uno cavando }.
export function drawBearDen(ctx, cam, grid, o, who, timeMs, sel = false) {
  if (sel) drawDigPick(ctx, cam, digOf('den' + o.id));
  if (who?.zz) drawSleepers(ctx, cam, grid, cam.x + (o.x + 0.5) * TILE * cam.z, cam.y + (o.y + 1) * TILE * cam.z, TILE * cam.z / 16, timeMs);
}
// Hay alguien durmiendo adentro: el aliento y las "z" que salen por la boca (de la osera o de la cueva).
export function drawSleepers(ctx, cam, grid, cx, foot, S, timeMs) {
  ctx.save();
  if (coldAt(grid, (cx - cam.x) / (S * 16), (foot - cam.y) / (S * 16) - 0.5)) for (let k = 0; k < 3; k++) {                    // con frío se ve el aliento que sale por la boca
    const t = (timeMs / 3200 + k / 3) % 1, r = Math.ceil((1 + t * 2.5)) * S;
    ctx.globalAlpha = 0.4 * Math.sin(t * Math.PI); ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round((cx + Math.sin(t * 5 + k) * 2 * S) / S) * S - r / 2, foot - (9 + t * 14) * S, r, r);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}
