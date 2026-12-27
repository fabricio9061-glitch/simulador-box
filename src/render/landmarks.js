// Mojones: el montón de piedras con un palo y una tira de tela que marca de quién es una veta (world/claims.js). Se pinta una vez por color,
// con la misma paleta de la sierra, y la tela flamea aparte (flags.js).
import { TILE } from './terrain-render.js?v=419';
import { HD_Z } from './hd.js';
import { drawFlag } from './flags.js?v=419';

// Tonos de la roca de la sierra, de la sombra a la luz (docs/ARTE.md).
const C = { a: '#3a3844', b: '#4e4c57', c: '#66646c', d: '#817e82', e: '#9d9896', f: '#bab4ac', w: '#6b4c31', W: '#8a6641', s: '#cfdaed', S: '#f6f9fd' };
const ART = [
  '......W.....',
  '......w.....',
  '......W.....',
  '......w.....',
  '......W.....',
  '......w.....',
  '....deeW....',
  '...cdeeec...',
  '...bcccdb...',
  '..deebdeec..',
  '.cdeefcdeec.',
  '.bcdddbcddcb',
  'deefcbdeefdc',
  'cdddcbcdddcb',
  '.abbaaabbba.',
];
const kept = {};
function pic(snowy, pick) {
  const k = `${snowy ? 1 : 0}${pick ? 1 : 0}`; if (kept[k]) return kept[k];
  const c = document.createElement('canvas'), g = c.getContext('2d'), W = 14, H = ART.length + 2; c.width = W; c.height = H;
  const solid = (x, y) => (ART[y]?.[x] ?? '.') !== '.';
  for (let y = -1; y <= ART.length; y++) for (let x = -1; x <= 12; x++) {
    if (solid(x, y)) { const top = snowy && !solid(x, y - 1) && y > 5; g.fillStyle = top ? (x & 1 ? C.s : C.S) : C[ART[y][x]]; g.fillRect(x + 1, y + 1, 1, 1); }
    else if (pick && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) { g.fillStyle = '#f2c94c'; g.fillRect(x + 1, y + 1, 1, 1); }
  }
  return (kept[k] = c);
}
export function markItems(grid, cam, vw, vh, list) {
  const t = TILE * cam.z;
  for (const [i, o] of grid.mojones ?? []) {
    const x = i % grid.w, y = (i / grid.w) | 0, sx = cam.x + x * t, sy = cam.y + y * t;
    if (sx > -t && sy > -t && sx < vw + t && sy < vh + 2 * t) list.push({ mojon: o, x: x + 0.5, y: y + 0.6 });
  }
}
export function drawMark(ctx, cam, it, color, snowy, picked, now) {
  const S = TILE * cam.z / 16, x = Math.round(cam.x + it.x * TILE * cam.z - 7 * S), y = Math.round(cam.y + (it.y + 0.25) * TILE * cam.z - 16 * S), c = pic(snowy, picked);
  ctx.fillStyle = 'rgba(20,18,40,0.2)'; ctx.fillRect(x + 2 * S, y + 15 * S, 12 * S, S);
  ctx.drawImage(c, x, y, c.width * S, c.height * S);
  drawFlag(ctx, x + 8 * S, y + S, S, color, now / 1000, 6, 4, it.x + it.y, null);
}
// De lejos: un punto del color del reino, para encontrar las vetas marcadas.
export function drawMarksFar(ctx, grid, cam, vw, vh) {
  if (cam.z >= HD_Z) return;
  const t = TILE * cam.z, r = Math.max(2, Math.round(t * 0.3));
  for (const [i, o] of grid.mojones ?? []) {
    const x = Math.round(cam.x + (i % grid.w + 0.5) * t), y = Math.round(cam.y + (((i / grid.w) | 0) + 0.6) * t);
    if (x < 0 || y < 0 || x > vw || y > vh) continue;
    ctx.fillStyle = C.b; ctx.fillRect(x - r, y, 2 * r, r);
    ctx.fillStyle = grid.terrColors?.[o.v] ?? '#ffffff'; ctx.fillRect(x, y - r, r, r);
  }
}
