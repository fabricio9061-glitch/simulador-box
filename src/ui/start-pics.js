// Los dibujos de «Cómo empieza» y del simulador de peleas (Mundo nuevo): una escena chica hecha con los mismos dibujos del juego, como las medallas. Si un
// animal, una casa o un aldeano se redibuja, la escena cambia sola.
import { beastFrame } from '../render/beasts.js?v=852';
import { humanFrame } from '../render/rig-human.js?v=852';
import { berryBushFrame, half, treeFrame } from '../render/plants.js?v=852';
import { campFrame, wellFrame } from '../render/yard.js?v=852';
import { houseFrame } from '../render/houses.js?v=852';
import { SPECIES } from '../data/species.js';
import { vnoise, bayer } from '../render/noise.js';

export const PIC_W = 52, PIC_H = 42;
const GRASS = ['#3f8a34', '#54993c', '#62a644', '#6fb04a', '#80bc58'];
const beast = (id, color, sex = 'M') => beastFrame(id, { sex, color, q: 0.37, shrink: SPECIES[id].scale ?? 1 });
const who = (color, sex, hair) => half(humanFrame({ color, hair, skin: '#d9a47a' }, sex, {}));
const tree = (shape, leaves, v) => half(treeFrame(shape, leaves, v));
// [dibujo, x del centro, y del pie, espejo], de atrás para adelante.
const SCENES = {
  god: () => [[tree('oak', 'green0', 1), 9, 20], [tree('oak', 'green1', 2), 24, 16], [tree('pine', 'pine', 0), 42, 21], [half(beast('deer', '#a8703f')), 32, 30, 1], [half(beast('rabbit', '#b59a7a')), 15, 36]],
  empty: () => [[tree('pine', 'pine', 1), 10, 21], [tree('oak', 'green1', 0), 27, 18], [tree('oak', 'green0', 2), 44, 24], [half(berryBushFrame(0, 1, 1)), 15, 34], [half(berryBushFrame(3, 1, 2)), 36, 38]],
  zero: () => [[tree('oak', 'green0', 2), 8, 17], [tree('pine', 'pine', 1), 45, 18], [half(campFrame(0)), 25, 33], [who('#c0504d', 'M', '#5a3a22'), 10, 37], [who('#c8963c', 'F', '#7a4a26'), 42, 38, 1]],
  fight: () => [[who('#d8483c', 'M', '#5a3a22'), 6, 20], [who('#d8483c', 'M', '#2b1d14'), 15, 27], [who('#d8483c', 'M', '#a0703a'), 5, 34], [who('#d8483c', 'M', '#1a1a1a'), 15, 40], [half(beast('bear', '#6b4a2e')), 37, 34, 1]],
  village: () => [[half(houseFrame(2)), 14, 24], [half(houseFrame(1)), 39, 21], [half(wellFrame()), 40, 38], [who('#4a78a8', 'F', '#3a2a1e'), 24, 34], [who('#c0504d', 'M', '#7a4a26'), 11, 40]],
};
function draw(id) {
  const c = document.createElement('canvas'); c.width = PIC_W; c.height = PIC_H; const x = c.getContext('2d'), k = id.length;
  for (let j = 0; j < PIC_H; j++) for (let i = 0; i < PIC_W; i++) { x.fillStyle = GRASS[Math.max(0, Math.min(4, Math.round(2 + (vnoise(i / 9, j / 6, k) - 0.5) * 3.4 + (vnoise(i / 2, j / 2, k + 9) - 0.5) * 1.6 + bayer(i, j) * 0.5)))]; x.fillRect(i, j, 1, 1); }
  for (const [img, cx, foot, flip] of SCENES[id]()) {
    x.save(); x.translate(cx, foot - img.height); if (flip) x.scale(-1, 1); x.drawImage(img, -(img.width >> 1), 0); x.restore();
  }
  return c.toDataURL();
}
const urls = new Map();
export function startPic(id) { if (!urls.has(id)) urls.set(id, draw(id)); return urls.get(id); }
