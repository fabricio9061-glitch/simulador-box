// Termiteros: torres de barro rojizo de la sabana (world/savanna.js). El bultito de tierra de alrededor lo pinta el suelo (diggings.js), como en
// cualquier hormiguero; la torre va acá, en el orden de quienes caminan, para que el que pasa por detrás quede tapado.
import { TILE } from './terrain-render.js';
import { hash } from '../core/rng.js';
import { isTermite } from '../world/savanna.js';
import { termiteFrame } from './plants.js?v=374';

const FOOT = 0.78;                                                        // dónde apoya, en la casilla
export const termiteLook = a => Math.floor(hash(a.x, a.y, 733) * 4) + (a.ants < 12 ? 4 : 0);   // la colonia chica todavía tiene una torre baja
export function termiteItems(grid, cam, vw, vh, list) {
  const t = TILE * cam.z;
  for (const a of grid.anthills ?? []) {
    if (a.dead) continue;
    const sx = cam.x + a.x * t, sy = cam.y + a.y * t;
    if (sx > -2 * t && sy > -t && sx < vw + t && sy < vh + 3 * t && isTermite(grid, a)) list.push({ termite: a, x: a.x + 0.5, y: a.y + FOOT - 0.15 });
  }
}
export function drawTermite(ctx, cam, a, picked) {
  const S = TILE * cam.z / 16, img = termiteFrame(termiteLook(a), picked), x = cam.x + (a.x + 0.5) * TILE * cam.z, y = cam.y + (a.y + FOOT) * TILE * cam.z;
  ctx.fillStyle = 'rgba(18,24,52,0.26)'; ctx.beginPath(); ctx.ellipse(x + 3 * S, y - S, 9 * S, 3 * S, 0, 0, 7); ctx.fill();
  ctx.drawImage(img, Math.round(x - img.width * S / 2), Math.round(y - (img.height - 2) * S), img.width * S, img.height * S);
}
