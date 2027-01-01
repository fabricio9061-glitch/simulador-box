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
import { growStage, treeAt, SAPLING_TICKS, ROT_TICKS } from '../world/trees.js';
import { readPixels } from './read-pixels.js';
import { half, foliage, isBare, treeFrame, shadowFrame, stumpFrame, stumpSize, saplingFrame, youngFrame, termiteFrame, snagFrame, fallenCactusFrame, berryBushFrame, burntBushFrame, tornBushFrame, VARIANTS } from './plants.js?v=881';

import { tornState } from '../world/torn.js';
import { burntStage, stumpLook } from '../world/cactus-fire.js?v=881';
const G = 8;                                                              // puntos por casilla
let layer = null;
// Rehacer la capa entera son miles de dibujos y copiar el mapa a la placa: trababa un cuadro cada vez que alguien talaba un árbol o maduraba una
// fruta. Se compara con lo que ya está pintado y se retoca solo alrededor de lo que cambió, de a FEW por vez.
const FEW = 5, MANY = 200;                                              // con más de MANY cambios, entera
let of = null, shown = new Map(), goal = [], want = new Map(), todo = [], job = null, pad = null;      // shown: lo pintado; goal: lo que tiene que haber, en orden (want, por casilla); todo: lo que falta retocar
export const farTodo = () => !!job || todo.length > 0;
const box = it => it[5] ??= edges(it);                                    // hasta dónde llega cada dibujo con su sombra
const edges = it => { const [x, y, img, s] = it, b = [x - (img.width >> 1), y + 1 - img.height, x - (img.width >> 1) + img.width, y + 1]; if (s) { const X = x + 2 - (s.width >> 1), Y = y - 1 - (s.height >> 1); b[0] = Math.min(b[0], X); b[1] = Math.min(b[1], Y); b[2] = Math.max(b[2], X + s.width); b[3] = Math.max(b[3], Y + s.height); } return b; };
const same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3];
function paint(ctx, items, dx = 0, dy = 0) {
  for (const [x, y, , s] of items) if (s) ctx.drawImage(s, x + 2 - (s.width >> 1) - dx, y - 1 - (s.height >> 1) - dy);   // primero todas las sombras
  for (const [x, y, img] of items) ctx.drawImage(img, x - (img.width >> 1) - dx, y + 1 - img.height - dy);
}
function retouch() {
  const put = layer.getContext('2d');
  for (const id of todo.splice(0, FEW)) {
    const a = shown.get(id), b = want.get(id), boxes = [a, b].filter(Boolean).map(box);
    const x0 = Math.max(0, Math.min(...boxes.map(q => q[0]))), y0 = Math.max(0, Math.min(...boxes.map(q => q[1]))), x1 = Math.min(layer.width, Math.max(...boxes.map(q => q[2]))), y1 = Math.min(layer.height, Math.max(...boxes.map(q => q[3])));
    if (b) shown.set(id, b); else shown.delete(id);
    if (x1 <= x0 || y1 <= y0) continue;
    pad ??= document.createElement('canvas'); pad.width = x1 - x0; pad.height = y1 - y0;
    const c = pad.getContext('2d', { willReadFrequently: true });
    paint(c, goal.filter(it => { const q = box(it); return q[0] < x1 && q[2] > x0 && q[1] < y1 && q[3] > y0; }), x0, y0);
    put.putImageData(readPixels(c), x0, y0);
  }
}
// Cuántas bayas, fruta y arbustos quemados se ven: si cambia, hay que rehacer la capa.
export function bushSum(grid) { let s = grid.bushList.length + fruitSum(grid); for (const a of grid.anthills ?? []) s += a.x * 7 + a.y * 31 + (a.ants < 12 ? 1 : 0); for (const i of grid.bushList) { const b = grid.burnt?.[i] ?? 0; s = (Math.imul(s, 31) + (b > BUSH_CHAR ? 7 + (b <= BUSH_SPROUT) : Math.floor(grid.berries[i]))) | 0; } return s; }
// more: seguir con lo que quedaba a medias (farTodo). Sin eso se vuelve a mirar el mapa: también de a pedazos, salvo la primera vez.
export function farTrees(map, grid, more = false) {
  if (!more || of !== map) job = look(map, grid);
  if (of !== map) while (job) step(); else if (job) step(); else retouch();
  return layer;
}
const step = () => { if (job.next().done) job = null; };
const ROWS = 12;                                                         // filas del mapa que se miran por vez
function* look(map, grid) {
  const { W, H, bio, seed } = map, now = grid.tickNow ?? 0;
  if (!layer || layer.width !== W * G || layer.height !== H * G) { of = null; layer = document.createElement('canvas'); layer.width = W * G; layer.height = H * G; }
  const items = [];
  for (let i = 0; i < W * H; i++) {
    if (i && i % (W * ROWS) === 0) yield;
    const until = grid.treeCutUntil[i];
    if (!grid.tree[i] && (!until || grid.built[i] || grid.plan[i] || grid.farm[i] || grid.blocked[i])) continue;
    const kind = treeAt(grid, i); if (!kind) continue;
    const x = i % W, y = (i / W) | 0, shape = kind[0], leaves = foliage(kind[1], lookOf(bio[i]), hash(x, y, seed + 5)), left = until - now;
    let img, tiny = false;
    if (grid.tree[i]) img = treeFrame(shape, leaves, Math.floor(hash(x, y, 91) * VARIANTS), false, false, fruitLevel(grid, i));
    else if (left <= SAPLING_TICKS) img = left <= SAPLING_TICKS / 2 ? youngFrame(shape, leaves, Math.floor(hash(x, y, 91) * VARIANTS)) : saplingFrame(shape, leaves, growStage(left));
    else if (shape === 'saguaro' && grid.snag?.[i]) {                      // cactus quemado: de pie, caído o ya deshecho
      const st = burntStage(grid, i, left); if (st === 'gone') continue;
      img = st === 'up' ? treeFrame(shape, 'char', Math.floor(hash(x, y, 91) * VARIANTS)) : fallenCactusFrame(Math.floor(hash(x, y, 61) * 5) % 2);
    }
    else if (left <= ROT_TICKS) continue;                                  // el tocón ya se pudrió
    else { tiny = !grid.snag?.[i] && stumpSize(shape) < 0.6; img = grid.snag?.[i] ? snagFrame(grid.snag[i] === 1, Math.floor(hash(x, y, 91) * 3)) : stumpFrame(shape, bio[i] === B.frost, false, stumpLook(shape, x, y, left)); }
    items.push([Math.round((x + 0.5 + (hash(x, y, 77) - 0.5) * 5 / 16) * G), Math.round((y + 1) * G), tiny ? half(half(img)) : half(img), grid.tree[i] && bio[i + 1] >= FIRST_LAND ? half(shadowFrame(shape, isBare(leaves))) : null, i]);
  }
  yield;
  for (const i of grid.bushList) {
    if (grid.grassMax(i) === 0) continue;
    const x = i % W, y = (i / W) | 0, b = grid.map.rad?.[i] ? BUSH_CHAR + 1 : grid.burnt?.[i] ?? 0;
    items.push([Math.round((x + 0.5) * G), Math.round((y + 0.98) * G), half(b > BUSH_CHAR ? burntBushFrame(b <= BUSH_SPROUT) : tornState(grid, i) ? tornBushFrame(tornState(grid, i) === 'mend', lookOf(bio[i]), Math.floor(hash(x, y, 91) * 3)) : berryBushFrame(Math.floor(grid.berries[i]), lookOf(bio[i]), Math.floor(hash(x, y, 91) * 3))), null, -1 - i]);
  }
  for (const a of grid.anthills ?? []) if (!a.dead && isTermite(grid, a)) items.push([Math.round((a.x + 0.5) * G), Math.round((a.y + 0.78) * G), half(termiteFrame(termiteLook(a))), null, `t${a.x},${a.y}`]);
  items.sort((a, b) => a[1] - b[1]);
  const fresh = new Map(items.map(it => [it[4], it])); goal = items; want = fresh; todo = [];
  if (of === map) { for (const it of items) if (!same(shown.get(it[4]), it)) todo.push(it[4]); for (const id of shown.keys()) if (!fresh.has(id)) todo.push(id); }
  if (of === map && todo.length <= MANY) return;
  const ctx = layer.getContext('2d'); ctx.clearRect(0, 0, layer.width, layer.height); paint(ctx, items);
  of = map; shown = new Map(fresh); todo = [];
}
