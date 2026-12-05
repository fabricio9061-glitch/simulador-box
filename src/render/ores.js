// Dibujo de los yacimientos: roca gris con luz arriba; el hierro con vetas óxido; el oro con pepitas que destellan.
// Sprites de 8x7 hechos a mano, guardados por tipo y variante.
import { TILE } from './terrain-render.js';
import { hash } from '../core/rng.js';

const ART = [
  ['..oooo..', '.oLLlro.', 'oLlllrro', 'olllrrdo', 'orlrrddo', '.oddddo.', '..oooo..'],
  ['...ooo..', '..oLLlo.', '.oLllrro', 'oLllrrdo', 'olrrrddo', 'oddddddo', '.oooooo.'],
];
// Obsidiana: lascas filosas de vidrio volcánico.
const SHARD = [
  ['...o....', '..oLo...', '.oLlro..', '.olrrdo.', 'olrrdddo', 'oldrrddo', '.oooooo.'],
  ['....oo..', '...oLro.', '..oLlrdo', '.olrrddo', 'oLlrrddo', 'olrdddo.', '.oooooo.'],
];
const PAL = {
  1: { o: '#2d2f36', L: '#c4c8cf', l: '#9ea3ad', r: '#80858f', d: '#5f636b', x: null },
  2: { o: '#2d2a28', L: '#b8b0a6', l: '#8f8780', r: '#a0582e', d: '#5e4a40', x: '#c9733a' },
  4: { o: '#120d18', L: '#b9b0f0', l: '#3b2f52', r: '#241a33', d: '#160f1f', x: '#7a6ac0' },   // obsidiana: vidrio negro con brillo violeta
  3: { o: '#3a2e14', L: '#d8d2c0', l: '#a59c88', r: '#e3b33a', d: '#6e6248', x: '#ffe27a' },
};
const cache = new Map();
function sprite(kind, v) {
  const key = kind * 10 + v;
  let c = cache.get(key);
  if (c) return c;
  c = document.createElement('canvas'); c.width = 8; c.height = 7;
  const x = c.getContext('2d'), P = PAL[kind];
  (kind === 4 ? SHARD : ART)[v].forEach((row, y) => [...row].forEach((ch, i) => {
    if (ch === '.') return;
    let col = P[ch];
    if (kind > 1 && ch === 'l' && (i + y) % 3 === 0) col = P.x;          // pepitas o vetas
    x.fillStyle = col; x.fillRect(i, y, 1, 1);
  }));
  cache.set(key, c);
  return c;
}

export function drawOres(ctx, grid, cam, now, vw, vh) {
  if (!grid.oreList?.length) return;
  const t = TILE * cam.z, W = grid.w, seed = grid.map.seed ?? 1;
  const base = t / 6;
  for (const i of grid.oreList) {
    const tx = i % W, ty = (i / W) | 0, x = cam.x + tx * t, y = cam.y + ty * t;
    if (x < -t || y < -t || x > vw + t || y > vh + t) continue;
    const kind = grid.ore[i], v = hash(tx, ty, seed + 77) > 0.5 ? 1 : 0, ox = (hash(tx, ty, seed + 78) - 0.5) * t * 0.35, oy = (hash(tx, ty, seed + 80) - 0.5) * t * 0.25;
    const s = cam.z >= 2 ? TILE * cam.z / 16 : base;                    // de cerca, el mismo tamaño de píxel que los sprites
    const dx = x + t / 2 - 4 * s + ox, dy = y + t - 6.5 * s + oy;
    if (kind > 1) { const ps = s * 0.5; ctx.drawImage(sprite(kind, 1 - v), x + t * 0.08, y + t * 0.62, 8 * ps, 7 * ps); }   // piedrita de la misma veta
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(dx + s, dy + 6 * s, 7 * s, s);   // sombra
    ctx.drawImage(sprite(kind, v), dx, dy, 8 * s, 7 * s);
    if (kind >= 3 && cam.z > 1.2) {                                          // destello del oro
      const ph = (now / 900 + hash(tx, ty, seed + 79) * 6) % 6;
      if (ph < 0.6) { const a = 1 - Math.abs(ph - 0.3) / 0.3; ctx.globalAlpha = a; ctx.fillStyle = kind === 4 ? '#e6e0ff' : '#fff6c8';
        ctx.fillRect(dx + 4 * s, dy + 1 * s, s * 0.8, s * 2.4); ctx.fillRect(dx + 2.8 * s, dy + 2.2 * s, s * 3.2, s * 0.8); ctx.globalAlpha = 1; }
    }
  }
}
