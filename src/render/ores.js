// Piedras y minerales. No son objetos apoyados: los pinta el suelo (cropOf en diggings.js) con la misma roca, el mismo grano y la misma
// luz que la sierra y las cuevas. Acá se vuelve a poner ese mismo recorte en el orden de quienes caminan, para que el que pasa por detrás
// quede tapado, y va el destello del oro y de la obsidiana.
import { TILE } from './terrain-render.js';
import { hash } from '../core/rng.js';
import { ORE } from '../world/ores.js';
import { digOf, rockSprite, underRock, GX } from './ground.js?v=336';
import { oreFoot, digAt } from './diggings.js?v=336';

// Las piedras a la vista, para ordenarlas con árboles, animales y casas: lo que pasa por detrás queda tapado (entity-render.js).
export function oreItems(grid, cam, vw, vh, list) {
  const t = TILE * cam.z, seed = grid.map.seed ?? 1;
  for (const i of grid.oreList ?? []) {
    const x = i % grid.w, y = (i / grid.w) | 0, sx = cam.x + x * t, sy = cam.y + y * t;
    if (grid.ore[i] && sx > -2 * t && sy > -2 * t && sx < vw + t && sy < vh + t) list.push({ ore: i, x, y: oreFoot(x, y, seed).foot / GX - 0.16 });
  }
}
// Hasta dónde llega la piedra en cada columna (en puntos del suelo): lo que hay entre la punta y el pie queda tapado.
function topsOf(w) {
  if (w.tops) return w.tops;
  const tops = w.tops = [];
  for (let X = w.x0; X <= w.x1; X++) { let y = w.y0; while (y <= w.y1 && !digAt(w, X, y, false).body) y++; tops.push(y > w.y1 ? Infinity : y); }
  return tops;
}
// ¿La piedra de la casilla i tapa a quien pisa en (x, feet)? half: su medio ancho. Rozarle los pies no cuenta: tiene que taparle un cuarto de casilla.
export function oreHides(i, x, feet, half) {
  const w = digOf('ore' + i); if (!w) return false;
  const tops = topsOf(w), a = Math.max(w.x0, Math.floor((x - half) * GX)), b = Math.min(w.x1, Math.floor((x + half) * GX));
  let n = 0;
  for (let X = a; X <= b; X++) if (feet * GX - tops[X - w.x0] >= 2 && ++n > 1) return true;
  return false;
}
// ¿El cuerpo de quien pisa en (x, feet) cae sobre el dibujo de la piedra, aunque sea de refilón?
export function oreTouches(i, x, feet, half) {
  const w = digOf('ore' + i);
  return !!w && (x + half) * GX >= w.x0 && (x - half) * GX <= w.x1 + 1 && feet * GX >= w.y0 && (feet - 0.8) * GX <= w.y1 + 1;
}
// Lo de abajo de una piedra que se aclara, antes de dibujar a los que caminan. a: cuánto se ve (1, del todo).
export function underOre(ctx, cam, i, snowy, a) {
  const w = digOf('ore' + i); if (!w) return;
  const s = TILE * cam.z / GX, put = c => c && ctx.drawImage(c, cam.x + w.x0 * s, cam.y + w.y0 * s, c.width * s, c.height * s);
  ctx.globalAlpha = a; put(underRock(w, i, false));
  if (snowy > 0) { ctx.globalAlpha = a * snowy; put(underRock(w, i, true)); }
  ctx.globalAlpha = 1;
}
// only: una sola piedra, la que toca en el orden de dibujo. Sin ella (de lejos) la piedra ya está en el suelo: van solo los destellos.
export function drawOres(ctx, grid, cam, now, vw, vh, snowy = 0, only = null, fa = 1) {
  if (!grid.oreList?.length) return;
  const t = TILE * cam.z, s = t / GX, seed = grid.map.seed ?? 1;
  for (const i of only != null ? [only] : grid.oreList) {
    const kind = grid.ore[i], tx = i % grid.w, ty = (i / grid.w) | 0, x = cam.x + tx * t, y = cam.y + ty * t;
    if (!kind || x < -t || y < -t || x > vw + t || y > vh + t) continue;
    const w = only != null && digOf('ore' + i);
    if (w) {
      const put = c => ctx.drawImage(c, cam.x + w.x0 * s, cam.y + w.y0 * s, c.width * s, c.height * s);
      ctx.globalAlpha = fa; put(rockSprite(w, false));                          // fa: medio transparente si tapa a alguien (entity-render.js)
      if (snowy > 0) { ctx.globalAlpha = snowy * fa; put(rockSprite(w, true)); }
      ctx.globalAlpha = 1;
    }
    if ((kind === ORE.GOLD || kind === ORE.OBSIDIAN) && cam.z > 1.2) {                                   // destello del oro y del vidrio
      const ph = (now / 900 + hash(tx, ty, seed + 79) * 6) % 6;
      if (ph < 0.6) {
        const f = oreFoot(tx, ty, seed), gx = cam.x + (Math.round(f.cx) - 2 + ((hash(tx, ty, seed + 81) * 5) | 0)) * s, gy = cam.y + (Math.round(f.foot) - 5) * s, n = ph > 0.15 && ph < 0.45 ? 1 : 0;
        ctx.globalAlpha = 1 - Math.abs(ph - 0.3) / 0.3; ctx.fillStyle = kind === ORE.OBSIDIAN ? '#e6e0ff' : '#fff6c8';
        ctx.fillRect(gx - n * s, gy, (2 * n + 1) * s, s); ctx.fillRect(gx, gy - n * s, s, (2 * n + 1) * s); ctx.globalAlpha = 1;
      }
    }
  }
}
