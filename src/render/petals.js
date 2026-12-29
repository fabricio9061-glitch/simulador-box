// Los pétalos que caen de los cerezos en flor. Salen de la copa de cada cerezo que se ve en pantalla, se hamacan, los lleva el
// viento de la isla y se apagan al tocar el suelo (los que ya cayeron los pinta ground.js). Se calculan del reloj, sin estado: el
// mismo pétalo cae siempre del mismo árbol. Florecen siempre los del cerezal; un cerezo suelto en otro bioma, no.
import { B } from '../world/biomes.js';
import { TILE } from './terrain-render.js?v=635';
import { treeAt } from '../world/trees.js';
import { hash } from '../core/rng.js';

const TONES = ['#d99ab0', '#f0b8cb', '#fbdbe5'], MOST = 260;                // cuántos a la vez, como mucho
let trees = [], of = null, version = -1, mapV = -1;
function cherries(grid) {
  if (of === grid && version === grid.treeVersion && mapV === grid.map.version) return trees;
  of = grid; version = grid.treeVersion; mapV = grid.map.version; trees = [];
  for (let i = 0; i < grid.tree.length; i++) if (grid.tree[i] && grid.map.bio[i] === B.cherry && treeAt(grid, i)?.[0] === 'cherry') trees.push(i);
  return trees;
}

export function drawPetals(ctx, grid, cam, vw, vh, now, wind) {
  const t = TILE * cam.z;
  if (t < 9 || !grid.tree) return;             // de lejos no se verían
  const size = Math.max(1, Math.round(t / 16)), seen = [];
  for (const i of cherries(grid)) {
    const x = cam.x + (i % grid.w) * t, y = cam.y + ((i / grid.w) | 0) * t;
    if (x > -t * 4 && y > -t && x < vw + t * 4 && y < vh + t * 4) seen.push(i);
  }
  if (!seen.length) return;
  const each = Math.min(3, MOST / seen.length), push = 0.3 + Math.abs(wind.s) * 2.2;
  for (const i of seen) for (let n = 0; n < Math.ceil(each); n++) {
    if (n + hash(i, n, 71) > each) continue;
    const life = 5200 + hash(i, n, 72) * 4200, u = now / life + hash(i, n, 73), turn = Math.floor(u), k = u - turn, r = q => hash(i * 7 + n, turn, q);
    if (r(74) > 0.6) continue;                                             // cada tanto uno no cae
    const sway = Math.sin(k * (9 + r(75) * 6) + r(76) * 6) * 0.22;
    const x = i % grid.w + 0.5 + (r(77) - 0.5) * 1.5 + Math.cos(wind.a) * push * k + sway, y = ((i / grid.w) | 0) + 0.8 - (1.7 - r(78) * 0.8) * (1 - k) + Math.sin(wind.a) * push * 0.4 * k;
    ctx.globalAlpha = Math.min(1, k * 6, (1 - k) * 5);
    ctx.fillStyle = TONES[Math.floor(r(79) * 3)];
    const flat = Math.sin(k * 22 + r(80) * 6) > 0;                          // gira: a veces se ve de canto
    ctx.fillRect(Math.round(cam.x + x * t), Math.round(cam.y + y * t), size * (flat ? 2 : 1), size);
  }
  ctx.globalAlpha = 1;
}
