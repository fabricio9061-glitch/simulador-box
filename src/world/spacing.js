// Que nada quede encimado en el suelo: cada piedra, veta y hormiguero tiene su lugar. El dibujo de una piedra o de un montículo
// mide 20 píxeles y la casilla 16, así que dos cosas en casillas pegadas se pisan aunque no compartan casilla.
// · Las vetas se abren: nunca dos piedras lado a lado ni una arriba de otra; en diagonal, a veces, para que parezcan una veta.
// · Ninguna piedra queda adentro de una cueva, sobre una mata ni escondida detrás del tronco y la copa de un árbol.
// · Un hormiguero va en tierra limpia: sin piedras alrededor, ni cuevas, oseras o madrigueras.
// Vale para los mundos nuevos y, una sola vez, para las partidas guardadas antes de la v238.
import { B } from './biomes.js';
import { hash } from '../core/rng.js';
import { ORE } from './ores.js';
import { onCave, buildingTiles } from './ground.js';
import { covered } from './drawn-room.js';

const near = (list, x, y, r) => (list ?? []).some(o => !o.dead && !o.gone && Math.abs(Math.floor(o.x) - x) <= r && Math.abs(Math.floor(o.y) - y) <= r);
const oreAround = (grid, x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (grid.inside(x + dx, y + dy) && grid.ore?.[(y + dy) * grid.w + x + dx]) return true; return false; };
const busy = (grid, i) => grid.tree[i] || grid.treeCutUntil?.[i] || grid.bush[i] || grid.farm[i] || grid.built[i] || grid.plan[i] || grid.road?.[i] || grid.blocked[i]
  || grid.lakeId?.[i] >= 0 || grid.lava?.[i] > 0.02 || grid.basalt?.[i] || grid.cone?.[i];

// ---- hormigueros ----
const ANT_BIOMES = new Set([B.meadow, B.savanna, B.hills, B.forest, B.cherry, B.desert, B.jungle]);
// ¿La tierra sirve para que el hormiguero siga vivo? (si le construyen, aran o inundan encima, se muere)
export const antSoil = (grid, i) => ANT_BIOMES.has(grid.map.bio[i]) && !grid.tree[i] && !grid.bush[i] && !grid.farm[i] && !grid.built[i] && !grid.plan[i]
  && !grid.road?.[i] && !grid.blocked[i] && !(grid.lakeId?.[i] >= 0) && !grid.brook?.[i] && !(grid.lava?.[i] > 0.02) && !grid.basalt?.[i] && !grid.cone?.[i] && !covered(grid, i);
// ¿Entra el montículo sin pisar nada? Piedras, cuevas, oseras y madrigueras.
export const moundRoom = (grid, x, y) => !oreAround(grid, x, y) && !onCave(grid, x, y, 1) && !near(grid.burrows, x, y, 1);
export const antSpot = (grid, x, y) => grid.inside(x, y) && antSoil(grid, y * grid.w + x) && moundRoom(grid, x, y);
// En un claro: sin árboles justo adelante (que las copas no lo tapen).
export const clearing = (grid, x, y) => { for (let dy = 1; dy <= 2; dy++) for (let dx = -1; dx <= 1; dx++) if (grid.inside(x + dx, y + dy) && grid.tree[(y + dy) * grid.w + x + dx]) return false; return true; };
// El lugar más cercano a (x, y) donde entra un hormiguero, o null. gap: distancia mínima a otro hormiguero.
export function antSpotNear(grid, x, y, r = 6, gap = 3, self = null) {
  let best = null, bd = 1e9;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const tx = x + dx, ty = y + dy, d = Math.hypot(dx, dy);
    if (d > r || !antSpot(grid, tx, ty) || (grid.anthills ?? []).some(a => a !== self && !a.dead && Math.hypot(a.x - tx, a.y - ty) < gap)) continue;
    const s = d + (clearing(grid, tx, ty) ? 0 : 2.5);
    if (s < bd) { bd = s; best = [tx, ty]; }
  }
  return best;
}

// ---- piedras y vetas ----
const HOME = { [ORE.ROCK]: new Set([B.meadow, B.savanna, B.hills, B.forest, B.cherry, B.desert, B.jungle, B.frost]), [ORE.IRON]: new Set([B.hills, B.mountain]), [ORE.GOLD]: new Set([B.mountain]), [ORE.COAL]: new Set([B.hills, B.mountain]) };
// Cuánto la tapan los árboles de adelante: el de justo abajo la esconde casi entera.
function hidden(grid, x, y) {
  let n = 0;
  for (let dy = 1; dy <= 2; dy++) for (let dx = -1; dx <= 1; dx++) if (grid.inside(x + dx, y + dy) && grid.tree[(y + dy) * grid.w + x + dx]) n += dx ? 0.7 : 2;
  return n;
}
function crowded(grid, x, y, seed) {
  const at = (dx, dy) => grid.inside(x + dx, y + dy) && grid.ore[(y + dy) * grid.w + x + dx];
  if (at(0, 0) || at(1, 0) || at(-1, 0) || at(0, 1) || at(0, -1)) return true;
  const diag = (at(1, 1) ? 1 : 0) + (at(-1, 1) ? 1 : 0) + (at(1, -1) ? 1 : 0) + (at(-1, -1) ? 1 : 0);
  return diag > 1 || (diag === 1 && hash(x, y, seed + 861) > 0.45);
}
// Acomoda las piedras: la que pisa algo se corre al lugar libre más cercano de su mismo terreno. La obsidiana queda donde se enfrió la lava.
function tidyOres(grid, w) {
  const roofs = buildingTiles(grid, 0, w), W = grid.w, seed = grid.map.seed ?? 1, all = grid.oreList.filter(i => grid.ore[i]), out = [];
  const kinds = all.map(i => grid.ore[i]), left = all.map(i => grid.oreLeft[i]);
  for (const i of all) if (grid.ore[i] !== ORE.OBSIDIAN) { grid.ore[i] = 0; grid.oreLeft[i] = 0; }
  const put = (i, k) => { grid.ore[i] = kinds[k]; grid.oreLeft[i] = left[k]; out.push(i); };
  let moved = 0;
  all.forEach((i, k) => {
    if (kinds[k] === ORE.OBSIDIAN) { out.push(i); return; }
    const x = i % W, y = (i / W) | 0, own = grid.basalt?.[i];                    // la piedra que dejó la lava puede quedarse en el basalto
    const bad = (tx, ty, j) => (busy(grid, j) && !(own && j === i)) || onCave(grid, tx, ty, 0) || (roofs.has(j) && j !== i) || near(grid.burrows, tx, ty, 1) || crowded(grid, tx, ty, seed);
    if (!bad(x, y, i) && hidden(grid, x, y) < 2) { put(i, k); return; }
    let best = -1, bs = 1e9;
    for (const r of [5, 12]) {
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        const tx = x + dx, ty = y + dy, j = ty * W + tx, d = Math.hypot(dx, dy);
        if (d > r || !grid.inside(tx, ty) || grid.ore[j] || !HOME[kinds[k]].has(grid.map.bio[j]) || bad(tx, ty, j)) continue;
        const s = d + hidden(grid, tx, ty) * 1.6 + hash(tx, ty, seed + 862) * 1.8;   // algo de azar: que la veta no quede en grilla
        if (s < bs) { bs = s; best = j; }
      }
      if (best >= 0) break;
    }
    if (best < 0 && (grid.ore[i] || onCave(grid, x, y, 0))) return;              // sin lugar, y ahí ya hay otra o tapa una cueva: se saca
    put(best < 0 ? i : best, k); moved++;
  });
  grid.oreList = out; grid.oreVersion = (grid.oreVersion ?? 0) + 1;
  for (const i of out) if (grid.flower?.[i]) { grid.flower[i] = 0; if (grid.nectar) grid.nectar[i] = 0; grid.flowerCount = Math.max(0, (grid.flowerCount ?? 1) - 1); }
  return moved;
}
// Corre los hormigueros que habían quedado pegados a una piedra o a una cueva, con su reina, su comida y sus hormigas.
function tidyAnthills(grid) {
  let moved = 0;
  for (const a of grid.anthills ?? []) {
    if (a.dead || moundRoom(grid, a.x, a.y)) continue;
    const at = antSpotNear(grid, a.x, a.y, 10, 3, a);
    if (at) { [a.x, a.y] = at; moved++; }
  }
  return moved;
}
// Una vez por mundo (se guarda en grid.tidied): después cada cosa nueva busca su lugar sola.
export function tidyGround(grid, w) {
  if (grid.tidied || !grid.ore) return 0;
  grid.tidied = 1;
  return tidyOres(grid, w) + tidyAnthills(grid);
}
