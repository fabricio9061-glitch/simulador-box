import { hash } from '../core/rng.js';
import { seasonLeaves } from '../world/seasons.js';
import { FIRST_LAND } from '../world/biomes.js';
import { treeAt, SAPLING_TICKS, ROT_TICKS } from '../world/trees.js';

export const TILE = 6;   // píxeles por casilla
// Árboles más grandes que una casilla (se dibujan encima, ordenados de arriba abajo).
// L luz, c copa, d sombra de la copa, t tronco, w corteza blanca, k marca de la corteza, o contorno.
const TREES = {
  oak: ['...occo...', '..oLLLco..', '.oLLLcccco', 'oLLccccccdo', 'oLcccccccdo', 'occcccccddo', '.occccddddo', '..oddoddo..', '....ott....', '....ott....', '...ottto...'],
  birch: ['...oco...', '..oLLco..', '.oLLccco.', '.oLcccdo.', 'oLLccccdo', 'oLcccccdo', '.occcddo.', '..odwdo..', '...owko..', '...owwo..', '...okwo..', '...owwo..'],
  pine: ['...oo...', '..oLco..', '..oLco..', '.oLccdo.', '..oLco..', '.oLcccdo', 'oLcccccdo', '.oLcccdo.', 'oLcccccddo', 'oddddddddo', '....tt....', '....tt....'],
  acacia: ['..occLLcco..', '.oLLLcccccco', 'occcccccdddo', '.oddddddddo.', '....ot.ot...', '.....otto...', '.....ot.....', '.....ot.....', '....ottto...'],
  palm: ['.oo...oo..', 'oLco.oLco.', '.ooLccdoo.', 'oLccccccdo', 'oco.ot.oco', '.o..ot..o.', '....ot....', '.....ot...', '.....ot...', '....ottto.'],
  bush: ['.occo.', 'oLccdo', 'occcdo', '.oddo.'],
};
export const LEAVES = {
  green: { L: [99, 179, 74], c: [63, 138, 52], d: [42, 97, 40] },
  autumn: { L: [242, 166, 90], c: [210, 120, 46], d: [156, 79, 34] },
  gold: { L: [236, 200, 92], c: [205, 160, 56], d: [150, 112, 40] },
  birch: { L: [154, 212, 104], c: [111, 176, 74], d: [75, 138, 53] },
  pine: { L: [72, 136, 80], c: [47, 107, 58], d: [31, 77, 43] },
  acacia: { L: [166, 189, 82], c: [127, 154, 58], d: [93, 116, 41] },
  palm: { L: [111, 196, 84], c: [79, 158, 53], d: [52, 112, 40] },
  bare: { L: [226, 232, 240], c: [128, 106, 86], d: [94, 76, 60] },          // invierno: ramas peladas con escarcha
  snowpine: { L: [240, 244, 250], c: [47, 107, 58], d: [31, 77, 43] },      // invierno: pino con nieve
  scorch: { L: [176, 104, 44], c: [110, 64, 34], d: [64, 40, 28] },         // árbol que arde: hojas tostadas
  char: { L: [84, 70, 62], c: [52, 42, 38], d: [30, 25, 24] },              // árbol que arde: casi carbón
};
const BARK = { t: [107, 74, 42], w: [232, 228, 218], k: [58, 53, 48], o: [24, 32, 24] };
const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// Lo que queda de pantalla alrededor del mapa, en hasta 4 franjas sin encimarse y en píxeles enteros (se meten menos de un
// píxel debajo del mapa, que se dibuja después). Mucho más barato que recortar con clip.
export function aroundMap(ctx, cam, mw, mh, vw, vh) {
  const k = ctx.getTransform().a || 1, up = v => Math.ceil(v * k) / k, dn = v => Math.floor(v * k) / k, lim = (v, m) => Math.max(0, Math.min(m, v));
  const l = lim(up(cam.x), vw), r = lim(dn(cam.x + mw), vw), t = lim(up(cam.y), vh), b = lim(dn(cam.y + mh), vh);
  if (r <= l || b <= t) return [[0, 0, vw, vh]];
  return [[0, 0, vw, t], [0, b, vw, vh - b], [0, t, l, b - t], [r, t, vw - r, b - t]].filter(([, , w, h]) => w > 0 && h > 0);
}

// Los árboles vistos de lejos. El suelo está en ground.js y el agua en water.js.
export class TerrainRenderer {
  // Capa de árboles (con sus sombras), aparte del terreno: se rehace cuando se tala o crece uno.
  renderTrees(map, grid) {
    const { W, H, bio, seed } = map, T = TILE, IW = W * T, IH = H * T;
    if (!this.trees || this.trees.width !== IW || this.trees.height !== IH) this.trees = canvasOf(IW, IH);
    const tctx = this.trees.getContext('2d'), img = tctx.createImageData(IW, IH), p = img.data;
    const trees = [];
    for (let i = 0; i < W * H; i++) if (grid.tree[i]) { const k = treeAt(grid, i); if (k) trees.push([i % W, (i / W) | 0, k]); }
    // Árboles: primero todas las sombras (óvalo al sureste), luego los árboles de arriba hacia abajo.
    const put = (x, y, c) => { if (x < 0 || y < 0 || x >= IW || y >= IH) return; const o = (y * IW + x) * 4; p[o] = c[0]; p[o + 1] = c[1]; p[o + 2] = c[2]; p[o + 3] = 255; };
    for (const [tx, ty, [shape]] of trees) {
      const g = TREES[shape], w = g[0].length, h = g.length;
      const bx = tx * T + 3 + Math.round((hash(tx, ty, seed + 13) - 0.5) * 3), by = ty * T + 5;
      for (let y = -1; y <= 1; y++) for (let x = -Math.ceil(w / 2); x <= Math.ceil(w / 2); x++) {
        if ((x * x) / ((w / 2 + 0.5) ** 2) + (y * y) / 2.2 > 1) continue;
        const X = bx + x + 2, Y = by + y + 1;
        if (X < 0 || Y < 0 || X >= IW || Y >= IH || bio[((Y / T) | 0) * W + ((X / T) | 0)] < FIRST_LAND) continue;
        const o = (Y * IW + X) * 4; if (!p[o + 3]) p[o + 3] = 72;
      }
    }
    for (const [tx, ty, [shape, leaves]] of trees) {
      const g = TREES[shape], w = g[0].length, h = g.length, pal = LEAVES[seasonLeaves(leaves, grid.season ?? 0, hash(tx, ty, seed + 5))];
      const bx = tx * T + 3 + Math.round((hash(tx, ty, seed + 13) - 0.5) * 3) - (w >> 1), top = ty * T + 6 - h;
      for (let y = 0; y < h; y++) for (let x = 0; x < g[y].length; x++) {
        const ch = g[y][x];
        if (ch === '.') continue;
        const c = pal[ch] ?? BARK[ch];
        if (c) put(bx + x, top + y, c);
      }
    }
    // Tocones de los árboles talados y, cuando falta poco para que vuelvan, un brote.
    const now = grid.tickNow ?? 0;
    for (let i = 0; i < W * H; i++) {
      const until = grid.treeCutUntil[i];
      if (!until || grid.tree[i] || grid.built[i] || grid.plan[i] || grid.farm[i] || grid.blocked[i] || !treeAt(grid, i)) continue;
      const tx = i % W, ty = (i / W) | 0, bx = tx * T + 2 + Math.round((hash(tx, ty, seed + 13) - 0.5) * 3), by = ty * T + 3;
      if (until - now > SAPLING_TICKS && until - now <= ROT_TICKS) continue;   // tocón podrido: tierra
      if (until - now <= SAPLING_TICKS) {                       // brote: tallito con dos hojas
        put(bx + 1, by, [99, 179, 74]); put(bx, by + 1, [63, 138, 52]); put(bx + 2, by + 1, [63, 138, 52]); put(bx + 1, by + 1, [94, 61, 34]); put(bx + 1, by + 2, [94, 61, 34]);
      } else if (grid.snag?.[i]) {                              // árbol quemado: tronco negro en pie
        for (let k = 0; k < 4; k++) put(bx + 1, by - 1 + k, k === 0 ? [64, 50, 44] : [34, 26, 23]);
        put(bx, by + 1, [34, 26, 23]); put(bx + 2, by, [47, 36, 32]); put(bx - 1, by + 3, [74, 66, 62]); put(bx + 3, by + 3, [74, 66, 62]);
      } else {                                                  // tocón: anillo claro arriba, corteza abajo
        put(bx, by + 1, [214, 170, 110]); put(bx + 1, by + 1, [184, 140, 86]); put(bx + 2, by + 1, [214, 170, 110]);
        put(bx, by + 2, [110, 72, 38]); put(bx + 1, by + 2, [94, 61, 34]); put(bx + 2, by + 2, [110, 72, 38]);
        put(bx - 1, by + 3, [74, 48, 26]); put(bx + 3, by + 3, [74, 48, 26]);
      }
    }
    tctx.putImageData(img, 0, 0);
  }
}
