// La osera: el lomo que se levanta, la boca y la tierra que sacaron son el mismo suelo (den en diggings.js). Acá va lo que se mueve: el
// aliento y las "z" de los que duermen adentro, y el borde amarillo de la elegida.
import { TILE } from './terrain-render.js';
import { digOf } from './ground.js?v=301';
import { drawDigPick } from './diggings.js?v=301';

// who: { zz: cuántos duermen adentro, dig: si hay uno cavando }.
export function drawBearDen(ctx, cam, grid, o, who, timeMs, sel = false) {
  if (sel) drawDigPick(ctx, cam, digOf('den' + o.id));
  if (who?.zz) drawSleepers(ctx, grid, cam.x + (o.x + 0.5) * TILE * cam.z, cam.y + (o.y + 1) * TILE * cam.z, TILE * cam.z / 16, timeMs);
}
// Hay alguien durmiendo adentro: el aliento y las "z" que salen por la boca (de la osera o de la cueva).
export function drawSleepers(ctx, grid, cx, foot, S, timeMs) {
  ctx.save();
  if (grid.season === 3) for (let k = 0; k < 3; k++) {                    // el aliento que sale por el agujero en la nieve
    const t = (timeMs / 3200 + k / 3) % 1, r = Math.ceil((1 + t * 2.5)) * S;
    ctx.globalAlpha = 0.4 * Math.sin(t * Math.PI); ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round((cx + Math.sin(t * 5 + k) * 2 * S) / S) * S - r / 2, foot - (9 + t * 14) * S, r, r);
  }
  ctx.fillStyle = '#e8f0ff'; ctx.strokeStyle = '#1a1830'; ctx.lineWidth = Math.max(1, S * 0.8); ctx.textAlign = 'center';
  for (let k = 0; k < 3; k++) {                                          // "z" que suben y se desvanecen
    const t = (timeMs / 2600 + k / 3) % 1;
    ctx.globalAlpha = Math.sin(t * Math.PI); ctx.font = `700 ${Math.max(7, (6 + k * 2 + t * 3) * S)}px "Pixelify Sans", sans-serif`;
    ctx.strokeText('z', cx + (8 + t * 9 + k * 2) * S, foot - (18 + t * 22) * S); ctx.fillText('z', cx + (8 + t * 9 + k * 2) * S, foot - (18 + t * 22) * S);
  }
  ctx.restore();
}
