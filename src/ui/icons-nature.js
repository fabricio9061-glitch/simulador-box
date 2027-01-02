// Íconos de Terreno para lo que se pone y se saca con la mano, además de árboles y piedras: plantas chicas, nidos, madrigueras y nenúfares. 40x40; lo que
// sale del suelo va en su terrón de isla. El termitero, las flores, las matas y los nenúfares son los mismos dibujos del mapa.
import { vnoise } from '../render/noise.js';
import { berryBushFrame, half, termiteFrame, treeFrame } from '../render/plants.js?v=905';
import { flowerTile } from '../render/flowers.js?v=905';
import { beeFrame } from '../render/bug-frames.js?v=905';
import { herbFrame } from '../render/herbs.js?v=905';
import { lilyLeaf, lilyFlower } from '../render/lilies.js?v=905';
import { FLOWERS } from '../world/insects.js';
import { nestPic } from '../render/bird-nests.js?v=905';
import { coralBody } from '../render/coral-body.js?v=905';

const hx = s => s.split(' ').map(c => '#' + c);
const DIRT = hx('4a3228 6a4a36 8c6846 aa8658 c6a474 e0c496'), DRY = hx('8a7a38 a8964a bba94f c9b95a dcc874 eedc94'), HOLE = hx('1c1016 2c1a1c');
const WAX = hx('7a4e1c a06a24 c48a2c e0a840 f4cc70 fbe4a0'), BARK = hx('33242c 50352f 745038 987048 bc9462'), LEAF = hx('1d3f38 28583a 377839 50963f 76b54b a9d267'), STONE = hx('3a3844 4e4c57 66646c 817e82 9d9896 bab4ac'), ANT = hx('2c1812 56301f 8a5238');
const dome = (p, cx, foot, w, h, pal, s) => p.each((x, y) => {              // un montón de tierra suelta, con el pie desparejo
  const u = (x + 0.5 - cx) / w; if (Math.abs(u) >= 1) return null;
  const top = foot - h * (1 - Math.abs(u) ** 1.7) + (vnoise(x / 2, 3, s) - 0.5) * 1.6, base = foot + 3.4 * Math.sqrt(1 - u * u) + (vnoise(x / 1.5, 8, s) - 0.5) * 2;
  if (y < top || y > base) return null;
  return [pal, 3 - u * 1.5 + (y - top < 1.6 ? 1.1 : 0) - (y - foot + h) / h * 0.5 + (vnoise(x / 1.5, y / 1.3, s + 1) - 0.5) * 3.2 - (base - y < 1.2 ? 1 : 0)];
});

const SAND = hx('a8874e c4a765 d9bf7c e8d58a f2e4a4 faf1c4'), TURF = hx('2f6236 3c7a3a 4f963f 62a845 86c258 a3d46c'), POND = hx('1e4a72 245882 2c6993 367ca0 4690aa 80b8ac');
// Una casa cavada: el lomo con el pasto de ahí, la boca oscura y la tierra que sacaron, desparramada adelante. big: la osera, más alta y con piedras en la entrada.
function dug(p, { cx, foot, w, h, mw, mh }, s) {
  p.each((x, y) => { const u = (x + 0.5 - cx) / (w * 0.95), v = (y + 0.5 - foot - 1.5) / 4.6, d = Math.hypot(u, v) + (vnoise(x / 1.8, y / 1.5, s) - 0.5) * 0.4; return y >= foot - 2 && d < 1 ? [DIRT, 4.2 - d * 1.6 - u + (vnoise(x / 1.4, y / 1.2, s + 1) - 0.5) * 2.4] : null; });
  p.each((x, y) => {
    const u = (x + 0.5 - cx) / w; if (Math.abs(u) >= 1) return null;
    const top = foot - h * (1 - Math.abs(u) ** 2.2) + (vnoise(x / 1.7, 3, s + 2) - 0.5) * 1.8, base = foot + 1.4 * (1 - u * u) + (vnoise(x / 1.4, 8, s + 3) - 0.5) * 1.6; if (y < top || y > base) return null;
    const k = (y - top) / (base - top);
    return k < 0.62 - Math.abs(u) * 0.1 + (vnoise(x / 1.2, 5, s + 4) - 0.5) * 0.3 ? [TURF, 4.2 - k * 3 - u * 1.3 + (vnoise(x / 1.2, y / 1.8, s + 5) - 0.5) * 2.2] : [DIRT, 2.6 - u * 1.2 - k + (vnoise(x / 1.5, y / 1.3, s + 6) - 0.5) * 2.4];
  });
  p.each((x, y) => { const u = (x + 0.5 - cx) / mw, v = (foot + 0.8 - y) / mh, d = v < 0 ? 9 : Math.hypot(u, Math.max(0, v - 0.35) / 0.65) + (vnoise(x / 1.6, y / 1.6, s + 7) - 0.5) * 0.16; return d < 0.86 ? [HOLE, v < 0.3 ? 1 : 0] : d < 1.12 ? [DIRT, v > 0.6 ? 0.6 : 1.4] : null; });
}
const herbs = (pal, list) => (p, { clod }) => { clod(p, pal); for (const [id, lv, v, x, y] of list) p.put(herbFrame(id, lv, v), x, y); };

// Una sola clase de flor, abierta, sobre la tierra donde crece.
const bed = (id, pal, list) => (p, { clod }) => { clod(p, pal); const k = FLOWERS.findIndex(f => f?.id === id); for (const [v, x, y] of list) p.put(flowerTile(k, 2, v, 1), x, y); };
const PATCH = [[1, 3, -4], [2, 19, -5], [0, 5, 3], [3, 20, 4]];

const SEA = hx('2c5a72 3a7186 4c8c98 62a4a8 7cbab4 a4d4c4');
// Un coral de verdad sobre su pedazo de fondo, con el agua alrededor.
const reef = (f, tint, sz) => (p, { clod }) => { clod(p, SEA); const b = coralBody({ f, tint, sz, alg: 1, weed: 0, sore: 0, s: 'sun', ph: 0.37, x: 0, y: 0 }); p.put(b.img, 20 - b.ax, 26 - b.ay); };
const twigTree = kind => (p) => { const t = half(treeFrame('oak', 'green0', 1)); p.put(t, 20 - t.width / 2, 36 - t.height); const n = nestPic([kind, 0, 0, 1, 0]); p.put(n.img, 20 - n.ax, 20 - n.ay); };
export const NATURE_ART = {
  shroom: herbs(undefined, [['shroom', 3, 0, 1, -5], ['shroom', 3, 1, 20, -4], ['shroom', 3, 2, 10, 4]]),
  staghorn: reef(0, 0, 1.1), tablecoral: reef(1, 0, 0.95), braincoral: reef(2, 0, 1.15), starcoral: reef(3, 0, 1.2),
  twig: twigTree('bare'), mud: twigTree('swallow'),
  weed(p, { clod }) {                                                       // matas de cintas que se mecen, con el pie en el fondo
    clod(p, SEA); const G = hx('1c4a44 2a6a50 3c8c58 60ae60 98d078');
    for (const [x0, y0, n, s] of [[10, 25, 5, 1], [28, 24, 5, 2], [19, 31, 6, 3]]) for (let k = 0; k < n; k++) { const len = 11 + (k * 7 + s * 5) % 7, at = x0 + (k - (n - 1) / 2) * 2; for (let q = 0; q < len; q++) { const x = at + Math.sin(q / 3 + k + s) * 1.3 + (k - (n - 1) / 2) * q * 0.07; p.dot(Math.round(x), y0 - q, G, 0.6 + q / len * 3 + (k & 1)); if (q > 2 && q < len - 2) p.dot(Math.round(x) + 1, y0 - q, G, q / len * 2.4 + (k & 1)); } }
  },
  web(p, { clod }) {                                                        // la rueda de seda entre dos matas
    clod(p); p.put(berryBushFrame(0, 1, 0), -9, 7); p.put(berryBushFrame(0, 1, 1), 18, 7);
    const S = hx('6e8494 9ab0bc c4d6de f4fafc'), cx = 20, cy = 15, R = 12;
    const line = (x0, y0, x1, y1, t) => { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))); for (let k = 0; k <= n; k++) p.dot(Math.round(x0 + (x1 - x0) * k / n), Math.round(y0 + (y1 - y0) * k / n), S, t); };
    const A = Array.from({ length: 10 }, (_, k) => k / 10 * 6.283 + 0.2), at = (a, r) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    p.each((x, y) => (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) < R ? [['rgba(20,34,46,.45)'], 0] : null));
    for (const a of A) line(cx, cy, ...at(a, R + 2), 1);
    for (const r of [3, 5.6, 8.4, 11.2]) A.forEach((a, k) => line(...at(a, r), ...at(A[(k + 1) % 10] + (k === 9 ? 6.283 : 0), r), r > 8 ? 3 : 2));
  },
  poppy: bed('poppy', undefined, PATCH), daisy: bed('daisy', undefined, PATCH), dandelion: bed('dandelion', undefined, PATCH), lavender: bed('lavender', DRY, PATCH), bluebell: bed('bluebell', undefined, PATCH),
  heather: bed('heather', undefined, PATCH), marigold: bed('marigold', SAND, PATCH), heliconia: bed('heliconia', undefined, PATCH), sunflower: bed('sunflower', undefined, [[1, 3, -3], [2, 20, -3], [0, 11, 5]]),
  nopal: herbs(SAND, [['nopal', 3, 1, 3, -4], ['nopal', 2, 2, 20, -3], ['nopal', 3, 4, 12, 3]]),
  barrel: herbs(SAND, [['barrel', 2, 0, 5, -4], ['barrel', 3, 3, 20, -2], ['barrel', 3, 1, 11, 4]]),
  aloe: herbs(DRY, [['aloe', 3, 1, 4, -3], ['aloe', 3, 2, 20, -2], ['aloe', 3, 4, 12, 4]]),
  cotton: herbs(DRY, [['cotton', 3, 1, 3, -4], ['cotton', 3, 2, 19, -4], ['cotton', 3, 3, 11, 3]]),
  chamomile: herbs(undefined, [['chamomile', 3, 1, 3, -4], ['chamomile', 3, 2, 18, -5], ['chamomile', 3, 0, 6, 2], ['chamomile', 3, 3, 20, 3]]),
  mint: herbs(undefined, [['mint', 3, 1, 3, -4], ['mint', 3, 2, 18, -5], ['mint', 3, 0, 5, 2], ['mint', 3, 3, 20, 3]]),
  bush(p, { clod }) { clod(p); p.put(berryBushFrame(5, 1, 0), 4, 5); },
  lily(p, { clod }) {
    clod(p, POND); for (const [w, t, x, y] of [[13, 5, 5, 20], [9, 2, 26, 20], [13, 0, 19, 26], [7, 4, 9, 29]]) p.put(lilyLeaf(w, t), x, y);
    const f = lilyFlower(true); p.put(f, 27 - f.width / 2, 31 - f.height); const g = lilyFlower(false); p.put(g, 12 - g.width / 2, 25 - g.height);
  },
  burrow(p, { clod }) { clod(p); dug(p, { cx: 20, foot: 27, w: 14, h: 13, mw: 5, mh: 7.4 }, 101); },
  den(p, { clod }) {
    clod(p); dug(p, { cx: 20, foot: 28, w: 18, h: 21, mw: 7.4, mh: 12 }, 131);
    for (const [cx, cy, r] of [[10, 29, 2.8], [30, 29.5, 3.2], [27, 32, 2]]) p.each((x, y) => { const u = (x + 0.5 - cx) / r, v = (y + 0.5 - cy) / (r * 0.8); return u * u + v * v < 1 ? [STONE, 3 - u * 1.4 - v * 1.6] : null; });
  },
  herb(p, { clod }) { clod(p, DRY); for (const [id, lv, v, x, y] of [['nopal', 3, 1, 2, -5], ['cotton', 3, 2, 18, -5], ['mint', 3, 0, 9, 2]]) p.put(herbFrame(id, lv, v), x, y); },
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
