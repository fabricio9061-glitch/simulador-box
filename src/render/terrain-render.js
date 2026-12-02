import { hash } from '../core/rng.js';
import { B, RGB, FIRST_LAND } from '../world/biomes.js';

export const TILE = 6;   // píxeles por casilla
const TREE = ['..cc..', '.cLcc.', 'cLcccc', 'cccccd', '.cddc.', '..tt..'];
const TREE_RGB = { c: [45, 106, 42], L: [86, 160, 66], d: [32, 78, 34], t: [107, 74, 42] };

// Dibuja el mapa completo en un canvas fuera de pantalla, píxel a píxel.
export class TerrainRenderer {
  canvas = document.createElement('canvas');
  #ctx = this.canvas.getContext('2d');
  #img = null;

  render(map, sea) {
    const { W, H, elev, bio, seed } = map, T = TILE, IW = W * T, IH = H * T;
    if (this.canvas.width !== IW || this.canvas.height !== IH || !this.#img) {
      this.canvas.width = IW; this.canvas.height = IH;
      this.#img = this.#ctx.createImageData(IW, IH);
    }
    const p = this.#img.data;
    for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
      const i = ty * W + tx, b = bio[i], e = elev[i], base = RGB[b];
      const ul = elev[Math.max(0, ty - 1) * W + Math.max(0, tx - 1)];
      const shade = b >= FIRST_LAND ? Math.max(-0.28, Math.min(0.22, (e - ul) * 6)) : 0;   // luz del noroeste
      let shore = false;
      if (b === B.shallow) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = tx + dx, Y = ty + dy;
        if (X >= 0 && Y >= 0 && X < W && Y < H && bio[Y * W + X] >= FIRST_LAND) shore = true;
      }
      const tree = (b === B.forest && hash(tx, ty, seed + 5) < 0.78) || (b === B.meadow && hash(tx, ty, seed + 6) < 0.05) || (b === B.hills && hash(tx, ty, seed + 7) < 0.12);
      const peak = b === B.mountain && hash(tx, ty, seed + 8) < 0.25;
      for (let py = 0; py < T; py++) for (let px = 0; px < T; px++) {
        let [r, g, bl] = base;
        const j = hash(tx * T + px, ty * T + py, seed + 3);
        let f = 1 + shade + (j - 0.5) * 0.07;
        if (b < FIRST_LAND) {
          f = 1 + (j > 0.93 && py % 3 === 0 ? 0.12 : 0) + (b === B.shallow ? (e - sea + 0.05) * 2 : 0);
          if (shore && (px + py + tx) % 3 === 0) [r, g, bl] = [170, 220, 240];
        }
        if (tree) {
          const c = TREE_RGB[TREE[py][px]];
          if (c) { [r, g, bl] = c; f = TREE[py][px] === 'c' ? 1 + shade * 0.5 : 1; }
        }
        if (peak && py < 3 && Math.abs(px - 2.5) < py + 0.5) { [r, g, bl] = [240, 242, 246]; f = 1; }
        const o = ((ty * T + py) * IW + tx * T + px) * 4;
        p[o] = Math.min(255, r * f); p[o + 1] = Math.min(255, g * f); p[o + 2] = Math.min(255, bl * f); p[o + 3] = 255;
      }
    }
    this.#ctx.putImageData(this.#img, 0, 0);
  }
}
