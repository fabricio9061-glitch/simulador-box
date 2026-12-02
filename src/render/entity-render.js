import { SPECIES } from '../data/species.js';
import { TILE } from './terrain-render.js';

// Sprites de 6x4 píxeles mirando a la derecha. B = cuerpo, S = manchas/oscuro, L = patas, T = cola clara, N = nariz.
const SPRITES = {
  cow:  ['....BB', 'BBSBBN', 'BSBBB.', 'L..L..'],
  wolf: ['....BB', 'BBBBBS', 'TBBBB.', '.L..L.'],
};
const LEG = '#3a2f28';

export function drawEntities(ctx, w, cam, selected) {
  const px = TILE / 6 * cam.z * 1.4;                // tamaño de un píxel del sprite en pantalla
  for (const e of w.query('Position', 'Species')) {
    const p = w.get(e, 'Position'), sp = SPECIES[w.get(e, 'Species').id];
    const g = w.get(e, 'Genes'), carcass = w.get(e, 'Carcass'), asleep = w.get(e, 'Brain')?.asleep;
    const s = px * (g?.size ?? 1);
    const cx = cam.x + p.x * TILE * cam.z, cy = cam.y + p.y * TILE * cam.z;
    if (carcass) {                                     // cadáver: mancha y huesos
      ctx.fillStyle = '#7a2b22'; ctx.fillRect(cx - 2.5 * s, cy - 0.5 * s, 5 * s, 2 * s);
      ctx.fillStyle = '#efe6d6'; ctx.fillRect(cx - 1.5 * s, cy, 3 * s, s * 0.7);
      continue;
    }
    const rows = SPRITES[w.get(e, 'Species').id], flip = p.face < 0;
    const ox = cx - 3 * s, oy = cy - (asleep ? 2 : 3) * s;
    ctx.globalAlpha = asleep ? 0.75 : 1;
    for (let r = 0; r < rows.length; r++) for (let c = 0; c < 6; c++) {
      const ch = rows[r][flip ? 5 - c : c];
      if (ch === '.' || (asleep && ch === 'L')) continue;
      ctx.fillStyle = ch === 'B' ? g.color : ch === 'S' ? sp.spot : ch === 'L' ? LEG : ch === 'N' ? '#e8a0a0' : '#d9d5cc';
      ctx.fillRect(ox + c * s, oy + r * s, s + 0.5, s + 0.5);
    }
    ctx.globalAlpha = 1;
    if (asleep && cam.z > 1.2) { ctx.fillStyle = '#eef2ff'; ctx.font = `${Math.round(4 * s)}px "Pixelify Sans", sans-serif`; ctx.fillText('z', cx + 3 * s, oy - s); }
    if (e === selected) { ctx.strokeStyle = '#f2c94c'; ctx.lineWidth = 2; ctx.strokeRect(ox - 2 * s, oy - 2 * s, 10 * s, 8 * s); }
  }
}
