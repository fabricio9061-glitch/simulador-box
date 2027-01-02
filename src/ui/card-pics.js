// El retrato de lo que crece o asoma del suelo, para su ficha: el mismo dibujo del mapa, encuadrado como los demás íconos.
import { foliage, treeFrame, stumpFrame, saplingFrame, youngFrame, snagFrame, fallenSnagFrame, fallenCactusFrame, berryBushFrame, burntBushFrame, tornBushFrame, half, VARIANTS } from '../render/plants.js?v=925';
import { herbPic, lyingArt } from '../render/herbs.js?v=925';
import { flowerPic } from '../render/flowers.js?v=925';
import { drawCave } from '../render/caves.js?v=925';
import { drawMark } from '../render/landmarks.js?v=925';
import { TILE } from '../render/terrain-render.js?v=925';
import { treeAt, growStage, SAPLING_TICKS, ROT_TICKS } from '../world/trees.js';
import { BUSH_CHAR, BUSH_SPROUT } from '../world/fire.js';
import { tornState } from '../world/torn.js';
import { burntStage, stumpLook } from '../world/cactus-fire.js?v=925';
import { fruitLevel } from '../world/harvest.js';
import { lookOf, frostTile, coldAt } from '../world/frost.js';
import { hash } from '../core/rng.js';
import { fitIcon } from './icons-hd.js?v=925';

const urls = new WeakMap();                                             // cada dibujo ya se guarda donde se pinta: alcanza con recordar su dirección
const url = (c, big) => { if (!c) return null; if (!urls.has(c)) urls.set(c, fitIcon(Math.max(c.width, c.height) > 40 ? half(c) : c, big)); return urls.get(c); };

export function treePic(grid, i, tick) {
  const kind = treeAt(grid, i); if (!kind) return null;
  const x = i % grid.w, y = (i / grid.w) | 0, leaves = foliage(kind[1], lookOf(grid.map.bio[i]), hash(x, y, (grid.map.seed ?? 0) + 5)), left = (grid.treeCutUntil[i] ?? 0) - tick, v = Math.floor(hash(x, y, 91) * 3);
  if (grid.tree[i]) return url(treeFrame(kind[0], leaves, Math.floor(hash(x, y, 91) * VARIANTS), false, false, fruitLevel(grid, i)));
  if (grid.snag?.[i] && kind[0] === 'saguaro' && left > SAPLING_TICKS) return url(burntStage(grid, i, left) === 'up' ? treeFrame('saguaro', 'char', Math.floor(hash(x, y, 91) * VARIANTS)) : fallenCactusFrame(Math.floor(hash(x, y, 61) * 5) % 2));
  if (grid.snag?.[i]) return url(left > ROT_TICKS ? snagFrame(grid.snag[i] === 1, v) : fallenSnagFrame(v));
  return url(left <= SAPLING_TICKS ? (left <= SAPLING_TICKS / 2 ? youngFrame(kind[0], leaves, Math.floor(hash(x, y, 91) * VARIANTS)) : saplingFrame(kind[0], leaves, growStage(left))) : stumpFrame(kind[0], frostTile(grid, i), false, stumpLook(kind[0], x, y, left)));
}
export function bushPic(grid, i) {
  const burnt = grid.map.rad?.[i] ? BUSH_CHAR + 1 : grid.burnt?.[i] ?? 0;
  return url(burnt > BUSH_CHAR ? burntBushFrame(burnt <= BUSH_SPROUT) : tornState(grid, i) ? tornBushFrame(tornState(grid, i) === 'mend', lookOf(grid.map.bio[i]), Math.floor(hash(i % grid.w, (i / grid.w) | 0, 91) * 3)) : berryBushFrame(Math.floor(grid.berries[i] ?? 0), lookOf(grid.map.bio[i]), Math.floor(hash(i % grid.w, (i / grid.w) | 0, 91) * 3)), 23);   // la mata mide 22: al doble llena el cuadro y solo se pierde el borde de los costados
}
export const tornPic = (grid, t) => url(lyingArt(grid, t));
export const plantPic = (grid, i) => url(herbPic(grid, i) ?? flowerPic(grid, i));

// Lo que solo sabe pintarse sobre el mapa se pinta una vez en un lienzo chico, con una cámara a su medida.
const kept = new Map();
function shot(key, size, x, y, paint) {
  if (kept.has(key)) return kept.get(key);
  if (kept.size > 60) kept.clear();
  const c = document.createElement('canvas'), g = c.getContext('2d'), z = 16 / TILE; c.width = c.height = size; g.imageSmoothingEnabled = false;
  paint(g, { z, x: size / 2 - x * 16, y: size * 0.7 - y * 16 });
  const u = fitIcon(size > 60 ? half(c) : c); kept.set(key, u); return u;
}
export const cavePic = (grid, k) => { const c = grid.caves[k]; return shot(`c${grid.map.seed}|${k}|${c.x},${c.y}|${coldAt(grid, c.x, c.y + 1)}|${c.art?.length ?? 0}`, 112, c.x + 0.5, c.y + 1, (g, cam) => drawCave(g, cam, grid, { cave: k, card: true })); };
export const markPic = (color, snowy) => shot(`m${color}|${snowy}`, 24, 0.5, 0.6, (g, cam) => drawMark(g, cam, { x: 0.5, y: 0.6, mojon: {} }, color, snowy, false, 0));
