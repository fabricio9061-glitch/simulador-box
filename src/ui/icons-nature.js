// Íconos de la sección «Nidos y flores», 40x40 como los de Terreno: lo que sale del suelo va en su terrón de isla.
// El termitero y las flores son los mismos dibujos del mapa.
import { vnoise } from '../render/noise.js';
import { termiteFrame } from '../render/plants.js?v=437';
import { flowerTile } from '../render/flowers.js?v=437';
import { beeFrame } from '../render/bug-frames.js?v=437';
import { FLOWERS } from '../world/insects.js';

const hx = s => s.split(' ').map(c => '#' + c);
const DIRT = hx('4a3228 6a4a36 8c6846 aa8658 c6a474 e0c496'), DRY = hx('8a7a38 a8964a bba94f c9b95a dcc874 eedc94'), HOLE = hx('1c1016 2c1a1c');
const WAX = hx('7a4e1c a06a24 c48a2c e0a840 f4cc70 fbe4a0'), BARK = hx('33242c 50352f 745038 987048 bc9462'), LEAF = hx('1d3f38 28583a 377839 50963f 76b54b a9d267'), ANT = hx('2c1812 56301f 8a5238');
const dome = (p, cx, foot, w, h, pal, s) => p.each((x, y) => {              // un montón de tierra suelta, con el pie desparejo
  const u = (x + 0.5 - cx) / w; if (Math.abs(u) >= 1) return null;
  const top = foot - h * (1 - Math.abs(u) ** 1.7) + (vnoise(x / 2, 3, s) - 0.5) * 1.6, base = foot + 3.4 * Math.sqrt(1 - u * u) + (vnoise(x / 1.5, 8, s) - 0.5) * 2;
  if (y < top || y > base) return null;
  return [pal, 3 - u * 1.5 + (y - top < 1.6 ? 1.1 : 0) - (y - foot + h) / h * 0.5 + (vnoise(x / 1.5, y / 1.3, s + 1) - 0.5) * 3.2 - (base - y < 1.2 ? 1 : 0)];
});

export const NATURE_ART = {
  anthill(p, { clod }) {                                                    // el montón de granos, la boca y una fila de hormigas que baja
    clod(p); dome(p, 19, 26, 13.5, 15, DIRT, 61);
    p.each((x, y) => { const d = Math.hypot((x + 0.5 - 18.5) / 3.2, (y + 0.5 - 14.4) / 1.7); return d < 0.8 ? [HOLE, y < 14 ? 0 : 1] : d < 1.4 ? [DIRT, y > 14 ? 5 : 3.4] : null; });
    for (const [x, y] of [[21, 17], [24, 20], [25, 24], [29, 27], [32, 30], [13, 21], [10, 27]]) { p.dot(x, y, ANT, 0); p.dot(x + 1, y, ANT, 1); p.dot(x + 2, y, ANT, 0); p.dot(x, y - 1, ANT, 2); p.dot(x, y + 1, ANT, 0); p.dot(x + 2, y + 1, ANT, 0); }
  },
  mound(p, { clod }) { clod(p, DRY); p.put(termiteFrame(0), 6, -3); },
  flowers(p, { clod }) {                                                    // un manchón con las del mapa, cada especie en su lugar
    clod(p);
    const at = id => FLOWERS.findIndex(f => f && f.id === id);
    for (const [id, v, x, y] of [['lavender', 1, 1, -4], ['poppy', 2, 12, -6], ['sunflower', 0, 23, -5], ['daisy', 0, 4, 2], ['bluebell', 1, 20, 3], ['marigold', 3, 12, 5]]) p.put(flowerTile(at(id), 2, v, 1), x, y);
  },
  hive(p) {                                                                 // el panal colgado de su rama, con la boca abajo y dos abejas
    for (let x = 1; x < 39; x++) { const y = 6 + Math.sin(x / 9) * 1.4 - x * 0.05, w = 4.4 - x * 0.06; for (let j = 0; j < w; j++) p.dot(x, Math.round(y + j), BARK, 3.6 - j / w * 3 + (vnoise(x / 3, j, 71) - 0.5) * 2); }
    p.each((x, y) => {
      const ny = (y + 0.5 - 21) / 13, nx = (x + 0.5 - 20) / (10.4 * Math.sqrt(Math.max(0.01, 1 - Math.max(0, ny * ny) * 0.96)) * (ny < -0.4 ? 1 + (ny + 0.4) * 0.5 : 1)); if (Math.abs(ny) > 1 || Math.abs(nx) > 1) return null;
      const row = (y + nx * nx * -2.2 + 40) / 3.6, k = row - Math.floor(row), door = Math.hypot((x + 0.5 - 20) / 2.6, (y + 0.5 - 28) / 2.2);
      if (door < 1.35) return door < 1 ? [HOLE, y < 28 ? 0 : 1] : [WAX, y > 28 ? 5 : 1];
      return [WAX, 3.3 - nx * 1.7 - ny * 0.7 + (k < 0.3 ? 0.9 : k > 0.74 ? -1.5 : 0) + (vnoise(x / 2.4, y / 1.6, 72) - 0.5) * 1.1];
    });
    for (const [cx, cy, r, s] of [[6, 7, 5, 1], [12, 4, 4.4, 2], [31, 5, 4.6, 3], [36, 8, 3.4, 4]]) p.each((x, y) => { const dx = (x + 0.5 - cx) / r, dy = (y + 0.5 - cy) / (r * 0.8), d = Math.hypot(dx, dy) + (vnoise(x / 1.4, y / 1.4, s + 80) - 0.5) * 0.7; return d < 1 ? [LEAF, 2.6 - dx - dy * 1.5 + (vnoise(x / 1.3, y / 1.1, s + 90) - 0.5) * 3] : null; });
    const b = beeFrame(1); p.put(b, 31, 25); p.x.save(); p.x.scale(-1, 1); p.x.drawImage(b, -9, 19); p.x.restore();
    p.x.save(); p.x.globalCompositeOperation = 'copy'; p.x.drawImage(p.c, 0, 3); p.x.restore();   // un poco más abajo: que no se salga de la ficha
  },
};
