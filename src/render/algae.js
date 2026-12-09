// Algas en el agua: matas verdes en el fondo bajito de la orilla que se mecen con el agua. Cuantas más algas le quedan a
// ese lago (o al mar), más casillas tienen y más tupidas: si los peces y las tortugas se las comen, se ven menos.
import { TILE } from './terrain-render.js';
import { algaeOf } from '../world/algae.js';

const h01 = (i, k) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
// Bajo el agua: verdes apagados y azulados, medio transparentes (el agua de encima les quita color y brillo), y la punta
// se pierde en el agua.
const COLS = [[56, 112, 92], [72, 126, 88], [48, 100, 100]];
const SEASON = [1, 1, 0.75, 0.35];                                       // en invierno casi no hay

export function drawAlgae(ctx, grid, cam, vw, vh, timeMs) {
  if (!grid.lakeId || !grid.lakes) return;
  const t = TILE * cam.z;
  if (t < 6) return;
  const x0 = Math.max(1, Math.floor(-cam.x / t)), y0 = Math.max(1, Math.floor(-cam.y / t));
  const x1 = Math.min(grid.w - 2, Math.ceil((vw - cam.x) / t)), y1 = Math.min(grid.h - 2, Math.ceil((vh - cam.y) / t));
  const lvl = new Map(), sea0 = SEASON[grid.season ?? 0] ?? 1, w = grid.w;
  const wet = i => grid.lakeId[i] >= 0 && grid.lakeWet[i];
  const px = Math.max(1, Math.round(t / 16));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * w + x;
    if (!wet(i)) continue;
    const k = grid.lakeId[i], L = grid.lakes[k];
    let a = lvl.get(k); if (a == null) lvl.set(k, a = algaeOf(grid, L) * sea0);
    if (a <= 0.02) continue;
    let near = 0;                                                        // crecen donde llega la luz: cerca de la orilla
    for (let dy = -2; dy <= 2 && !near; dy++) for (let dx = -2; dx <= 2; dx++) { const j = i + dy * w + dx; if (j >= 0 && j < grid.lakeId.length && !wet(j)) { near = Math.abs(dx) + Math.abs(dy) <= 2 ? 1 : 0.5; if (near === 1) break; } }
    if (!near && !L.sea && L.size < 40) near = 0.4;                       // el laguito chico es todo bajito
    if (!near || h01(i, 1) > a * near * 0.85) continue;
    const n = 1 + Math.floor(h01(i, 2) * 3 * a);
    const bx = cam.x + x * t, by = cam.y + y * t;
    for (let s = 0; s < n; s++) {
      const sx = bx + (0.15 + h01(i, 3 + s) * 0.7) * t, sy = by + (0.35 + h01(i, 7 + s) * 0.55) * t;
      const len = (3 + h01(i, 11 + s) * 4) * px, sway = Math.sin(timeMs / 900 + i * 0.7 + s) * 1.2 * px;
      const [r, g, b] = COLS[(i + s) % 3];
      for (let q = 0; q < len; q += px) {                                // un tallo que ondula, de abajo hacia arriba
        const f = q / len;
        ctx.fillStyle = `rgba(${r},${g},${b},${(0.34 * (1 - f * 0.7)).toFixed(3)})`;
        ctx.fillRect(Math.round(sx + sway * f * f + Math.sin(f * 4 + s) * px * 0.6), Math.round(sy - q), px, px);
      }
      ctx.fillStyle = `rgba(${r},${g},${b},0.22)`;
      ctx.fillRect(Math.round(sx - px), Math.round(sy), px * 3, px);      // la base, pegada al fondo
    }
  }
}
