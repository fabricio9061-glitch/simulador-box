// Minerales: rocas sueltas (piedra), vetas de hierro en colinas y montañas, y oro escaso en lo alto.
// Cada yacimiento aguanta unos golpes y se agota para siempre: hay que ir buscando vetas nuevas.
import { B } from './biomes.js';
import { hash } from '../core/rng.js';

export const ORE = { NONE: 0, ROCK: 1, IRON: 2, GOLD: 3, OBSIDIAN: 4, COAL: 5 };   // la obsidiana solo aparece donde se enfría la lava; el carbón lo pone coal-mine.js y sale por una mina
export const ORE_ITEM = { 1: 'stone', 2: 'iron', 3: 'gold', 4: 'obsidian', 5: 'coal' };
export const ORE_NAME = { 1: 'Roca', 2: 'Veta de hierro', 3: 'Veta de oro', 4: 'Obsidiana', 5: 'Veta de carbón' };
export const ORE_HITS = { 1: 3, 2: 5, 3: 3, 4: 4, 5: 12 };       // golpes que aguanta; cuánto da cada uno, en RESOURCES (build.js)
const HITS = ORE_HITS;

export function initOres(grid) {
  const { w, h } = grid, map = grid.map, seed = map.seed ?? 1, n = w * h;
  grid.ore = new Uint8Array(n); grid.oreLeft = new Uint8Array(n); grid.oreList = []; grid.oreVersion = 0;
  const bio = map.bio, rnd = (k, x, y) => hash(x, y, seed * 31 + k);
  const set = (i, k) => { if (grid.ore[i] || grid.tree?.[i]) return; grid.ore[i] = k; grid.oreLeft[i] = HITS[k]; grid.oreList.push(i); };
  // Vetas: centros al azar en colinas y montaña; cada una se extiende como una mancha de 4 a 8 casillas.
  const vein = (kind, biomes, count, size) => {
    const mids = [];
    for (let c = 0, tries = 0; c < count && tries < count * 60; tries++) {
      const x = (rnd(kind * 7 + tries, tries, c) * w) | 0, y = (rnd(kind * 11 + tries, c, tries) * h) | 0, i = y * w + x;
      if (!biomes.includes(bio[i])) continue;
      if (tries < count * 40 && mids.some(m => Math.hypot(m[0] - x, m[1] - y) < 12)) continue;   // cada veta en su lugar, no una encima de otra
      mids.push([x, y]); c++;
      let cx = x, cy = y;
      for (let k = 0; k < size + ((rnd(kind, x, y + k) * 4) | 0); k++) {
        const j = cy * w + cx;
        if (cx >= 0 && cy >= 0 && cx < w && cy < h && biomes.includes(bio[j])) set(j, kind);
        const d = (rnd(kind + 3, cx + k, cy) * 4) | 0;
        cx += [1, -1, 0, 0][d]; cy += [0, 0, 1, -1][d];
      }
    }
  };
  const scale = n / (160 * 120);
  vein(ORE.GOLD, [B.mountain], Math.max(2, Math.round(3 * scale)), 3);
  vein(ORE.IRON, [B.hills, B.mountain], Math.max(4, Math.round(9 * scale)), 4);
  // Rocas sueltas: salpicadas en colinas, sabana y pradera, más en las colinas.
  for (let i = 0; i < n; i++) {
    const b = bio[i], x = i % w, y = (i / w) | 0, r = rnd(5, x, y);
    if ((b === B.hills && r > 0.93) || ((b === B.meadow || b === B.savanna || b === B.desert || (b === B.frost && grid.map.painted?.[i] !== B.iceisle)) && r > 0.985) || ((b === B.forest || b === B.cherry || b === B.jungle) && r > 0.992)) set(i, ORE.ROCK);
  }
}

// Un golpe más al yacimiento: devuelve el mineral sacado o null. Al agotarse desaparece del mapa.
export function mineOre(grid, i) {
  const k = grid.ore[i];
  if (!k) return null;
  if (--grid.oreLeft[i] <= 0) { grid.ore[i] = 0; grid.oreList.splice(grid.oreList.indexOf(i), 1); grid.oreVersion++; }
  return ORE_ITEM[k];
}
