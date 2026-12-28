// Los árboles y los arbustos vistos de lejos: los mismos dibujos de plants.js a la mitad, pintados sobre una sola capa del tamaño del mapa con
// 8 puntos por casilla (el grano del suelo). Así, al acercar la cámara, cada árbol sigue siendo el mismo y en el mismo lugar.
// La capa se rehace cuando se tala, brota o se quema uno y cuando cambia lo que cuelga de arbustos y frutales.
import { lookOf } from '../world/frost.js';
import { isTermite } from '../world/savanna.js';
import { termiteLook } from './termites.js';
import { hash } from '../core/rng.js';
import { B, FIRST_LAND } from '../world/biomes.js';
import { BUSH_CHAR, BUSH_SPROUT } from '../world/fire.js';
import { fruitLevel, fruitSum } from '../world/harvest.js';
import { treeAt, SAPLING_TICKS, ROT_TICKS } from '../world/trees.js';
import { half, foliage, isBare, treeFrame, shadowFrame, stumpFrame, saplingFrame, termiteFrame, snagFrame, fallenCactusFrame, berryBushFrame, burntBushFrame, VARIANTS } from './plants.js?v=490';

import { burntStage } from '../world/cactus-fire.js?v=490';
const G = 8;                                                              // puntos por casilla
let layer = null;
// Cuántas bayas, fruta y arbustos quemados se ven: si cambia, hay que rehacer la capa.
export function bushSum(grid) { let s = grid.bushList.length + fruitSum(grid); for (const a of grid.anthills ?? []) s += a.x * 7 + a.y * 31 + (a.ants < 12 ? 1 : 0); for (const i of grid.bushList) { const b = grid.burnt?.[i] ?? 0; s = (Math.imul(s, 31) + (b > BUSH_CHAR ? 7 + (b <= BUSH_SPROUT) : Math.floor(grid.berries[i]))) | 0; } return s; }
export function farTrees(map, grid) {
  const { W, H, bio, seed } = map, now = grid.tickNow ?? 0;
  if (!layer || layer.width !== W * G || layer.height !== H * G) { layer = document.createElement('canvas'); layer.width = W * G; layer.height = H * G; }
  const ctx = layer.getContext('2d'), items = [];
  ctx.clearRect(0, 0, layer.width, layer.height);
  for (let i = 0; i < W * H; i++) {
    const until = grid.treeCutUntil[i];
    if (!grid.tree[i] && (!until || grid.built[i] || grid.plan[i] || grid.farm[i] || grid.blocked[i])) continue;
    const kind = treeAt(grid, i); if (!kind) continue;
    const x = i % W, y = (i / W) | 0, shape = kind[0], leaves = foliage(kind[1], lookOf(bio[i]), hash(x, y, seed + 5)), left = until - now;
    let img;
    if (grid.tree[i]) img = treeFrame(shape, leaves, Math.floor(hash(x, y, 91) * VARIANTS), false, false, fruitLevel(grid, i));
    else if (left <= SAPLING_TICKS) img = saplingFrame(shape, leaves, left < SAPLING_TICKS / 2 ? 1 : 0);
    else if (shape === 'saguaro' && grid.snag?.[i]) {                      // cactus quemado: de pie, caído o ya deshecho
      const st = burntStage(grid, i, left); if (st === 'gone') continue;
      img = st === 'up' ? treeFrame(shape, 'char', Math.floor(hash(x, y, 91) * VARIANTS)) : fallenCactusFrame(Math.floor(hash(x, y, 61) * 5) % 2);
    }
    else if (left <= ROT_TICKS) continue;                                  // el tocón ya se pudrió
    else img = grid.snag?.[i] ? snagFrame(grid.snag[i] === 1, Math.floor(hash(x, y, 91) * 3)) : stumpFrame(shape, bio[i] === B.frost);
    items.push([Math.round((x + 0.5 + (hash(x, y, 77) - 0.5) * 5 / 16) * G), Math.round((y + 1) * G), half(img), grid.tree[i] && bio[i + 1] >= FIRST_LAND ? half(shadowFrame(shape, isBare(leaves))) : null]);
  }
  for (const i of grid.bushList) {
    if (grid.grassMax(i) === 0) continue;
    const x = i % W, y = (i / W) | 0, b = grid.map.rad?.[i] ? BUSH_CHAR + 1 : grid.burnt?.[i] ?? 0;
    items.push([Math.round((x + 0.5) * G), Math.round((y + 0.98) * G), half(b > BUSH_CHAR ? burntBushFrame(b <= BUSH_SPROUT) : berryBushFrame(Math.floor(grid.berries[i]), lookOf(bio[i]), Math.floor(hash(x, y, 91) * 3))), null]);
  }
  for (const a of grid.anthills ?? []) if (!a.dead && isTermite(grid, a)) items.push([Math.round((a.x + 0.5) * G), Math.round((a.y + 0.78) * G), half(termiteFrame(termiteLook(a))), null]);
  items.sort((a, b) => a[1] - b[1]);
  for (const [x, y, , s] of items) if (s) ctx.drawImage(s, x + 2 - (s.width >> 1), y - 1 - (s.height >> 1));   // primero todas las sombras
  for (const [x, y, img] of items) ctx.drawImage(img, x - (img.width >> 1), y + 1 - img.height);
  return layer;
}
