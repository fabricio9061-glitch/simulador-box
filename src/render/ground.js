// El suelo entero: arena, pastos, tierra de bosque, colinas y sierra, con el mismo grano que el agua y la lava (8 puntos por
// casilla) y un solo dibujo para todos los zooms. Se guarda para todo el mapa y solo se rehace el pedazo que cambia.
// Va en dos pasadas. La primera decide QUÉ hay en cada punto: qué suelo (con bordes redondeados y torcidos) y a qué escalón
// de la sierra pertenece. La segunda lo pinta mirando a los vecinos, y de ahí sale el volumen:
// · La roca sube por repisas. Donde un escalón cae hacia el sur se ve el paredón, con sus grietas y su sombra al pie; las
//   repisas tienen lajas con luz de arriba a la izquierda, y en las bajas crece el pasto.
// · El pasto está más alto que la arena: termina en un filo de briznas que cuelga y le hace sombra.
// · Cada suelo tiene lo suyo: ondas de viento, conchillas y algas secas en la playa; hojas caídas y musgo en el bosque;
//   tierra seca en la sabana; piedras que asoman en las colinas.
// · Los campos arados son este mismo suelo dado vuelta: el pasto termina en briznas que cuelgan sobre los surcos y los terrones
//   saltan afuera. syncFields rehace el pedacito que cambia cuando un aldeano ara. El trigo va encima, en farms.js.
// · Hormigueros, madrigueras, oseras, nidos y caminos también son este suelo, movido por quien vive ahí: su forma está en
//   diggings.js y syncDigs repinta lo que cambió. El peñasco de las golondrinas es un paredón chico, igual que el de las cuevas.
// La nieve de la tierra nevada es otro dibujo igual, que sigue el mismo relieve y deja ver los paredones.
import { hash } from '../core/rng.js';
import { B, BIOMES, RGB, FIRST_LAND } from '../world/biomes.js';
import { vnoise as grid2, lerpArr } from './noise.js';
import { noiseAt } from './lava-texture.js?v=525';
import { hueShade } from './pixel-light.js?v=525';
import { coneShape, coneSeed } from './volcano.js?v=525';
import { FARM } from '../world/farm.js';
import { treeAt } from '../world/trees.js';
import { slopeAt, RAMP_R } from '../world/height.js';
import { onRock } from '../world/ground.js';
import { gather, digAt, roadsIn, cropOf, seamAt, seamTone, M as DIG, UP } from './diggings.js?v=525';
import { GX, rockMass, rockHeight, snowMass, nearRock, footBiome, stepOf, tallAt, dropChips, caveWalls } from './mountain.js?v=525';
import { late } from '../core/budget.js?v=525';

export { GX };
const PAD_ROCK = 26;                                           // puntos de más que se calculan alrededor: lo más alto que puede ser un paredón
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const pack = c => ((255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0;
// Ruido suave girado: derecho, los manchones salen alineados con la pantalla y se nota la cuadrícula.
const vnoise = (x, y, k) => grid2(x * 0.82 + y * 0.57, y * 0.82 - x * 0.57, k);
const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
const ramp = (c, ks) => ks.map(k => hueShade(...c, k, 0.7));

// Tonos de cada suelo, de la sombra a la luz. El del medio es el color del bioma: con él combinan el pasto, las cuevas y las oseras.
const SOIL = [];
SOIL[B.beach] = ramp(RGB[B.beach], [0.8, 0.88, 0.94, 1, 1.12, 1.3]);
SOIL[B.savanna] = ramp(RGB[B.savanna], [0.78, 0.87, 0.94, 1, 1.05, 1.11]);
SOIL[B.meadow] = ramp(RGB[B.meadow], [0.77, 0.87, 0.94, 1, 1.05, 1.11]);
SOIL[B.forest] = ramp(RGB[B.forest], [0.74, 0.85, 0.93, 1, 1.06, 1.13]);
SOIL[B.desert] = ramp(RGB[B.desert], [0.68, 0.8, 0.91, 1, 1.09, 1.18, 1.27]);
SOIL[B.cherry] = ramp(RGB[B.cherry], [0.76, 0.86, 0.94, 1, 1.06, 1.12]);
SOIL[B.jungle] = ramp(RGB[B.jungle], [0.66, 0.79, 0.9, 1, 1.09, 1.2]);
SOIL[B.frost] = ramp([146, 140, 118], [0.68, 0.8, 0.91, 1, 1.09, 1.18]);                                  // la tierra helada que asoma donde no hay nieve
SOIL[B.hills] = ramp(RGB[B.hills], [0.75, 0.86, 0.93, 1, 1.06, 1.13]);
SOIL[B.waste] = ramp(RGB[B.waste] ?? [141, 134, 114], [0.62, 0.76, 0.88, 1, 1.1, 1.2]);
const SICK = ramp([148, 156, 62], [0.6, 0.78, 0.94, 1.12, 1.32]);                                 // el musgo enfermo de la tierra radiactiva
const EARTH = [[96, 72, 52], [122, 94, 64], [146, 115, 78], [168, 136, 94]];                         // tierra pelada
const DUST = [[142, 128, 74], [160, 142, 86], [176, 156, 98], [192, 172, 114]];                           // peladar de la sabana y la colina, casi del color del pasto
const LITTER = [[86, 68, 40], [122, 88, 44], [156, 112, 50], [184, 142, 66]];                         // hojas secas
const PETAL = [[190, 126, 142], [216, 154, 172], [236, 182, 198], [248, 212, 222]];   // pétalos de cerezo
const ROCK = [[43, 41, 53], [58, 56, 68], [78, 76, 87], [102, 100, 108], [129, 126, 130], [157, 152, 150], [186, 180, 172]];
const SNOW = [[142, 158, 194], [176, 191, 221], [207, 218, 237], [230, 237, 247], [246, 249, 253]];
const TILL = [[62, 38, 36], [84, 53, 40], [108, 70, 44], [132, 89, 54], [156, 110, 68], [184, 138, 90]];   // tierra dada vuelta, de la sombra a la luz
const HEAP = [[84, 58, 46], [110, 78, 56], [136, 99, 66], [160, 121, 80], [184, 146, 98], [206, 172, 122]];     // tierra que sacó un animal
const HOLE = [[26, 19, 24], [42, 30, 31], [62, 45, 38]], STRAW = [[92, 76, 44], [124, 102, 54], [156, 132, 68], [184, 160, 88], [208, 188, 116], [228, 212, 148]], ROOT = [[78, 54, 38], [122, 90, 60]], BONE = [[206, 196, 176], [238, 232, 214]];
const hexes = l => l.split(' ').map(h => { const n = parseInt(h, 16); return [n >> 16, (n >> 8) & 255, n & 255]; });    // minerales, con los mismos siete escalones que la roca
const RUST = hexes('33262f 4a3238 654042 7f4f45 98624f b07c62 c69a7e'), QUARTZ = hexes('4a4859 65636f 84818a a29ea3 bcb7b5 d2ccc4 e8e2d6'), GOLD = hexes('54402f 7a5a30 a27a34 c89a3a e2b94c f2d676 fdf0b4'), GLASS = hexes('15111f 211b31 31284b 493d6c 6f629c a196cc d3cbf2'), COAL = hexes('08080c 0c0b11 121118 191922 23242e 3a3d4a 9aa2b6');
const SHELL = [[250, 240, 226], [226, 170, 150]], WRACK = [[148, 130, 80], [162, 142, 90]], WOOD = [[120, 88, 58], [176, 142, 100]];
const burnt = (c, t) => mix(c, [142, 84, 62].map(q => Math.min(255, q * (0.42 + t * 0.15))), 0.34), old = c => mix(c, [34, 30, 38], 0.5);   // roca del volcán: con óxido, y la colada vieja
const sandyB = b => b === B.beach || b === B.desert, P = {
  red: ROCK.map((c, t) => pack(burnt(c, t))), redder: ROCK.map((c, t) => pack(mix(burnt(c, t), [150, 78, 54].map(q => Math.min(255, q * (0.42 + t * 0.15))), 0.4))), old: ROCK.map(c => pack(old(c))),
  soil: SOIL.map(r => r.map(pack)), earth: EARTH.map(pack), dust: DUST.map(pack), litter: LITTER.map(pack), petal: PETAL.map(pack), rock: ROCK.map(pack), snow: SNOW.map(pack),
  till: SOIL.map((r, b) => TILL.map((c, t) => pack(mix(c, r[t], sandyB(b) ? 0.42 : b === B.savanna ? 0.24 : 0.1)))),   // cada campo tira al color de su tierra
  brook: ['#5f9fa8', '#79b6ba', '#64a7b3', '#569bb0', '#a6d8da'].map(c => pack([1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)))),   // la crecida: agua baja, clara
  dig: SOIL.map((r, b) => HEAP.map((c, t) => pack(mix(c, r[t], sandyB(b) ? 0.45 : 0.12)))), wet: SOIL.map((r, b) => HEAP.map((c, t) => pack(mix(c.map((v, j) => v * [0.8, 0.76, 0.76][j]), r[t], sandyB(b) ? 0.4 : 0.06)))),
  turf: SOIL.map((r, b) => ramp(RGB[b === B.beach ? B.savanna : b] ?? r[3], [0.5, 0.62, 0.75, 0.87, 0.97, 1.06, 1.17, 1.3]).map(pack)),   // el pasto de un lomo: más sombra y más luz que el llano
  trail: SOIL.map(r => HEAP.map((c, t) => pack(mix(c, r[t], 0.42)))), hole: HOLE.map(pack), scree: ROCK.map(c => pack(mix(c, [142, 112, 82].map(v => v * (0.3 + (c[0] / 186) * 0.95)), 0.55))), cobble: ROCK.map(c => pack(mix(c, [158, 138, 104], 0.24))), straw: STRAW.map(pack), root: ROOT.map(pack), bone: BONE.map(pack),
  rust: RUST.map(pack), quartz: QUARTZ.map(pack), gold: GOLD.map(pack), glass: GLASS.map(pack), coal: COAL.map(pack),
  clay: [[132, 88, 62], [176, 128, 90], [200, 154, 110], [214, 172, 126], [226, 190, 146]].map(pack), gravel: [[92, 62, 58], [124, 84, 68], [152, 108, 82], [178, 134, 100], [202, 162, 124], [224, 192, 152]].map(pack),   // barro partido y pedregal del desierto
  sick: SICK.map(pack), shell: SHELL.map(pack), wrack: WRACK.map(pack), wood: WOOD.map(pack),
  moss: SOIL.map(r => r.map((c, t) => pack(mix(c, ROCK[clamp(t + 1, 0, 6)], 0.28)))),                 // pasto que crece en la roca
  blend: SOIL.map(a => SOIL.map(b => a.map((c, t) => pack(mix(c, b[Math.min(t, b.length - 1)], 0.5))))),                       // el medio tono entre dos pastos
};

let map = null, seaLvl = 0, W = 0, H = 0, bioWas = null, elevWas = null, placesWas = '';
let soil = null, soft = null, lakeSide = null;            // por casilla: qué suelo es (el del pie en la sierra, el de la orilla en el agua), cuánta tierra hay alrededor, ¿da a un lago?
let rampsWas = [];
// Cuánta tierra hay en un punto (0 agua, 1 tierra), con la misma curva que usa la orilla del agua. Desde DRY hay roca; antes, no se pinta.
const DRY = 0.55;
function landAt(X, Y) {
  const tx = X >> 3, ty = Y >> 3;
  if (soft[ty * W + tx] === 1 && soft[Math.min(H - 1, ty + 1) * W + tx] === 1 && soft[Math.max(0, ty - 1) * W + tx] === 1 && soft[ty * W + Math.min(W - 1, tx + 1)] === 1 && soft[ty * W + Math.max(0, tx - 1)] === 1) return 1;
  const fx = (X + 0.5) / GX, fy = (Y + 0.5) / GX;
  return lerpArr(soft, W, H, fx + (noiseAt(fx * 2.6 + 31, fy * 2.6) - 0.5) * 0.85, fy + (noiseAt(fx * 2.6, fy * 2.6 + 77) - 0.5) * 0.85);
}
const dryAt = (X, Y) => X >= 0 && Y >= 0 && X < W * GX && Y < H * GX && landAt(X, Y) >= DRY;
let ground = null, snow = null, snowBox = null;
const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const groundCanvas = () => ground;

// ---- los campos ----
let till = null, zone = null, fields = new Set(), rained = false;   // por casilla: 1 si está arada; 1 si está marcada sin arar. fields: las que hay pintadas
const stale = new Set(), staleSnow = new Set();            // casillas que cambiaron y falta repintar, en el suelo y en la nieve
// ---- lo que cavaron, juntaron o gastaron en el suelo (diggings.js) ----
let digs = new Map(), crags = [], roadsOf = null, roadWas = null, stoneRoad = null, dug = null, digsAt = 0, digsTick = -1;
export const digOf = key => digs.get(key), digEntries = () => digs.entries();
const VEIN = { [DIG.RUST]: P.rust, [DIG.QUARTZ]: P.quartz, [DIG.GOLD]: P.gold, [DIG.GLASS]: P.glass, [DIG.COAL]: P.coal };
// Una piedra suelta, recortada del suelo ya pintado: los mismos puntos, para taparle los pies a quien pasa por detrás.
export function rockSprite(w, white) {
  const f = white ? 'cutSnow' : 'cut';
  if (w[f]) return w[f];
  const from = white ? snow : ground, bw = w.x1 - w.x0 + 1, bh = w.y1 - w.y0 + 1, c = canvasOf(bw, bh), x = c.getContext('2d');
  if (!from) return c;
  for (let X = 0; X < bw; X++) for (let y = 0; y < bh; y++) {
    if (!digAt(w, w.x0 + X, w.y0 + y, white).body) continue;
    const y0 = y; while (y < bh && digAt(w, w.x0 + X, w.y0 + y, white).body) y++;
    x.drawImage(from, w.x0 + X, w.y0 + y0, 1, y - y0, X, y0, 1, y - y0);
  }
  return (w[f] = c);
}
// El suelo que habría si la piedra no estuviera: un pedazo liso de al lado, con la forma de la piedra. Se pone debajo de quien está
// detrás cuando la piedra se aclara; si no, parece parado encima. Sin un lugar parecido cerca, null.
export function underRock(w, i, white) {
  const f = white ? 'bareSnow' : 'bare';
  if (w[f] !== undefined) return w[f];
  const grid = roadsOf, from = white ? snow : ground;
  if (!grid || !from) return null;
  const at = plainNear(grid, w, i);
  if (!at) return (w[f] = null);
  const c = canvasOf(w.x1 - w.x0 + 1, w.y1 - w.y0 + 1), x = c.getContext('2d');
  x.drawImage(from, w.x0 + at[0] * GX, w.y0 + at[1] * GX, c.width, c.height, 0, 0, c.width, c.height);
  x.globalCompositeOperation = 'destination-in'; x.drawImage(rockSprite(w, white), 0, 0);
  return (w[f] = c);
}
// El lugar liso más parecido y más cercano donde entra la piedra: sin obras, caminos, agua ni otra piedra. Otro bioma se acepta, pero resta.
function plainNear(grid, w, i) {
  const bio = grid.map.bio, hard = onRock(grid, i % W, (i / W) | 0), x0 = w.x0 >> 3, x1 = w.x1 >> 3, y0 = w.y0 >> 3, y1 = w.y1 >> 3;
  const cost = (x, y) => {
    const j = y * W + x;
    if (x < 0 || y < 0 || x >= W || y >= H || bio[j] < FIRST_LAND || dugAt(j) || grid.ore?.[j] || grid.farm?.[j] || grid.road?.[j] || onRock(grid, x, y) !== hard) return 99;
    return bio[j] === bio[i] ? 0 : 1;
  };
  let best = null, least = 99;
  for (let r = 2; r <= 14 && r * 0.5 < least; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    let n = r * 0.5;
    for (let y = y0; y <= y1 && n < least; y++) for (let x = x0; x <= x1 && n < least; x++) n += cost(x + dx, y + dy);
    if (n < least) { least = n; best = [dx, dy]; }
  }
  return best;
}
export const dugAt = i => dug?.[i] > 0 || crags.some(c => c.on.includes(i));                       // ¿la casilla está removida o es camino? (ahí no crece pasto ni flores)
function markTiles(x0, y0, x1, y1) { for (let y = Math.max(0, y0 >> 3); y <= Math.min(H - 1, y1 >> 3); y++) for (let x = Math.max(0, x0 >> 3); x <= Math.min(W - 1, x1 >> 3); x++) { const i = y * W + x; stale.add(i); staleSnow.add(i); } }
function cover(w, d) {                                         // las casillas que tapa de verdad
  if (w.on) { for (const i of w.on) dug[i] += d; return; }
  w.on = [];
  for (let y = Math.max(0, w.y0 >> 3); y <= Math.min(H - 1, w.y1 >> 3); y++) for (let x = Math.max(0, w.x0 >> 3); x <= Math.min(W - 1, w.x1 >> 3); x++) {
    let n = 0; for (const [a, b] of [[4, 4], [2, 2], [6, 2], [2, 6], [6, 6]]) if (digAt(w, x * GX + a, y * GX + b, false).body) n++;
    if (n > 1) { w.on.push(y * W + x); dug[y * W + x] += d; }
  }
}
// Mira cada tanto qué cambió y anota qué pedazos repintar; los pinta syncFields.
export function syncDigs(grid, now = performance.now()) {
  const tick = grid.tickNow ?? 0;
  if (dug?.length !== W * H) { dug = new Uint8Array(W * H); digs.clear(); crags = []; roadWas = new Uint8Array(W * H); stoneRoad = new Float32Array(W * H); digsTick = -1; }
  roadsOf = grid;
  if (tick === digsTick ? now - digsAt < 1000 : now - digsAt < 250) return;
  digsAt = now; digsTick = tick;
  const seen = new Set();
  for (const w of gather(grid, tick)) {
    const was = digs.get(w.key); seen.add(w.key);
    if (was?.sig === w.sig) continue;
    if (w.p.kind) w.dry = dryAt;
    if (was) { cover(was, -1); markTiles(was.x0, was.y0, was.x1, was.y1); }
    digs.set(w.key, w); cover(w, 1); markTiles(w.x0, w.y0, w.x1, w.y1);
  }
  for (const [k, w] of digs) if (!seen.has(k)) { digs.delete(k); cover(w, -1); markTiles(w.x0, w.y0, w.x1, w.y1); }
  const rocks = [...(grid.swallowNests ?? []).filter(n => n.on === 'rock' && !n.gone), ...(grid.coalMines ?? []).map(m => ({ x: m.x + 0.5, y: m.y + 1, z: 1.9 }))], same = (a, b) => a.x === b.x && a.y === b.y;
  const moved = [...rocks.filter(n => !crags.some(c => same(c, n))), ...crags.filter(c => !rocks.some(n => same(c, n)))];
  crags = rocks.map(n => ({ x: n.x, y: n.y, z: n.z }));
  crags.forEach(c => { c.on = [-3, -2, -1, 0].flatMap(b => [-1, 0, 1].map(a => (Math.floor(c.y) + b) * W + Math.floor(c.x) + a)); });
  for (const n of moved) markTiles(n.x * GX - 16, n.y * GX - 32, n.x * GX + 18, n.y * GX + 6);
  for (let i = 0; i < roadWas.length; i++) if (grid.road && roadWas[i] !== grid.road[i]) { dug[i] += (grid.road[i] ? 1 : 0) - (roadWas[i] ? 1 : 0); roadWas[i] = grid.road[i]; stoneRoad[i] = roadWas[i] === 3 ? 1 : 0; stale.add(i); staleSnow.add(i); }
}

// Mira qué campos cambiaron (arados, abandonados, tapados por una casa, mojados) y repinta solo esos pedazos.
export function syncFields(grid) {
  const touch = i => { stale.add(i); staleSnow.add(i); }, rain = grid.weather === 'rain', now = grid.farmList ?? [];
  for (const i of now) {
    const f = grid.farm[i], a = f >= FARM.TILLED ? 1 : 0, z = f === FARM.ZONED ? 1 : 0;
    if (a !== till[i] || z !== zone[i]) { till[i] = a; zone[i] = z; touch(i); }
    if (f) fields.add(i);
  }
  for (const i of fields) if (!grid.farm[i]) { till[i] = zone[i] = 0; fields.delete(i); touch(i); }
  syncPetals(grid);
  if (rain !== rained) { rained = rain; for (const i of fields) if (till[i]) stale.add(i); }
  repaint(stale, false);
}
// ---- lo que cae de los cerezos ----
// Debajo de cada cerezo del cerezal hay pétalos. Se mira cuando se pinta el terreno: lo que ya cayó se queda aunque talen el árbol. shed: cuánto hay en cada casilla.
let shed = null, shedOf = null, shedV = -1;
function syncPetals(grid) {
  const v = grid.map.version ?? 0; if (shedOf === grid && shedV === v && shed.length === W * H) return;
  const was = shedOf === grid && shed?.length === W * H ? shed : null;
  shed = new Float32Array(W * H); shedOf = grid; shedV = v;
  for (let i = 0; i < W * H; i++) if (grid.tree[i] && grid.map.bio[i] === B.cherry && treeAt(grid, i)?.[0] === 'cherry') {
    const x = i % W, y = (i / W) | 0;
    for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const X = x + a, Y = y + b, d = Math.hypot(a, b); if (d < 2.6 && X >= 0 && Y >= 0 && X < W && Y < H) shed[Y * W + X] = Math.min(1, shed[Y * W + X] + (d < 0.5 ? 0.6 : d < 1.5 ? 0.3 : 0.12)); }
  }
  if (was) for (let i = 0; i < W * H; i++) shed[i] = Math.max(shed[i], was[i]);
  for (let i = 0; i < W * H; i++) if (shed[i] !== (was?.[i] ?? 0)) stale.add(i);
}
// Repinta casillas sueltas, juntando las vecinas en un solo pedazo. Con un tope de tiempo: lo que falte va en el cuadro que sigue.
// Lo que está a la vista, enseguida; lo de afuera se junta y va de a poco (casi siempre cambia otra vez antes de que alguien lo mire).
let sight = null, asideAt = 0, put = 0;
export function groundView(cam, vw, vh, tile) { const z = tile * cam.z; sight = [-cam.x / z - 3, -cam.y / z - 3, (vw - cam.x) / z + 3, (vh - cam.y) / z + 3]; }
const seen = i => { const x = i % W, y = (i / W) | 0; return !sight || (x >= sight[0] && y >= sight[1] && x <= sight[2] && y <= sight[3]); };
const frostNear = (x0, y0, x1, y1) => { for (let y = Math.max(0, y0 - 5); y <= Math.min(H - 1, y1 + 5); y++) for (let x = Math.max(0, x0 - 5); x <= Math.min(W - 1, x1 + 5); x++) if (soil[y * W + x] === B.frost || map.bio[y * W + x] === B.frost) return true; return false; };
// Un pedazo grande tarda varios milésimos: se pinta de a pocas filas por cuadro (SLICE) y aparece entero cuando está. Si mientras tanto cambió otra
// casilla de ahí, quedó anotada y se pinta después; si cambió el mapa (syncGround), se deja y se anota de nuevo.
let job = null;                                                          // { g: lo que falta pintar, box, white }
const SLICE = 1.2;
function goOn() { const end = performance.now() + (late(5) ? SLICE / 2 : SLICE); do if (job.g.next().done) { job = null; return true; } while (performance.now() < end); return false; }
function dropJob() { if (!job) return; const [x0, y0, x1, y1] = job.box, set = job.white ? staleSnow : stale; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set.add(y * W + x); job = null; }
function repaint(set, white) {
  if (job) { if (job.white === white) goOn(); return; }
  if (!set.size) return;
  if (late(5) && ++put < 6) return;                                       // este cuadro ya viene cargado: en uno de los que siguen
  put = 0;
  let first = -1; for (const i of set) if (seen(i)) { first = i; break; }
  if (first < 0) { const now = performance.now(); if (now - asideAt < 400) return; asideAt = now; }
  for (const end = performance.now() + 2; set.size;) {
    const i = first >= 0 ? first : set.values().next().value, ox = i % W, oy = (i / W) | 0; let x0 = ox, y0 = oy, x1 = ox, y1 = oy;
    for (const j of set) { const x = j % W, y = (j / W) | 0; if (Math.abs(x - ox) < 7 && Math.abs(y - oy) < 7) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); set.delete(j); } }
    x0 = Math.max(0, x0 - 2); y0 = Math.max(0, y0 - 2); x1 = Math.min(W - 1, x1 + 2); y1 = Math.min(H - 1, y1 + 2);
    let rock = false; for (let y = Math.max(0, y0 - 2); y <= Math.min(H - 1, y1 + 2) && !rock; y++) for (let x = Math.max(0, x0 - 2); x <= Math.min(W - 1, x1 + 2); x++) if (nearRock(map, x, y)) { rock = true; break; }
    rock ||= crags.some(c => c.x > x0 - 4 && c.x < x1 + 5 && c.y > y0 - 1 && c.y < y1 + 6);
    if (!white || frostNear(x0, y0, x1, y1)) { job = { g: painting(x0, y0, x1, y1, white, rock ? PAD_ROCK : 12), box: [x0, y0, x1, y1], white }; if (!goOn()) return; }         // lejos de la sierra no hay paredones: alcanza con mirar poco alrededor
    if (first < 0 || performance.now() > end) break;
    first = -1; for (const j of set) if (seen(j)) { first = j; break; }
    if (first < 0) break;
  }
}

// Pone al día el suelo con el mapa. Si solo cambió un pedazo (el pincel), rehace ese pedazo.
export function syncGround(m, sea, grid = null) {
  const places = JSON.stringify([m.caves?.map(c => [c.x, c.y]), m.volcanoes?.map(v => [v.x, v.y])]);
  const wereRamps = rampsWas; rampsWas = m.ramps ?? [];
  const fresh = m !== map || sea !== seaLvl || m.W !== W || m.H !== H || places !== placesWas;
  if (fresh) job = null; else dropJob();
  if (m !== map || till?.length !== m.W * m.H) { till = new Float32Array(m.W * m.H); zone = new Float32Array(m.W * m.H); fields.clear(); stale.clear(); staleSnow.clear(); dug = null; digs.clear(); crags = []; roadWas = new Uint8Array(m.W * m.H); }
  map = m; seaLvl = sea; W = m.W; H = m.H; placesWas = places;
  const N = W * H;
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  if (fresh) {
    x0 = y0 = 0; x1 = W - 1; y1 = H - 1;
    if (ground?.width !== W * GX || ground.height !== H * GX) ground = canvasOf(W * GX, H * GX);
    bioWas = Uint8Array.from(m.bio); elevWas = Float32Array.from(m.elev);
  } else {
    for (let i = 0; i < N; i++) if (m.bio[i] !== bioWas[i] || m.elev[i] !== elevWas[i]) {
      const x = i % W, y = (i / W) | 0; bioWas[i] = m.bio[i]; elevWas[i] = m.elev[i];
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    const sig = r => r.p.join(), was = new Set(wereRamps.map(sig)), now = new Set(rampsWas.map(sig));   // las cuestas que aparecen o se van, aunque queden lejos del pincel
    for (const r of [...wereRamps.filter(r => !now.has(sig(r))), ...rampsWas.filter(r => !was.has(sig(r)))]) markTiles(r.x0, r.y0, r.x1, r.y1);
    if (x1 < 0) return;
    x0 = Math.max(0, x0 - 8); y0 = Math.max(0, y0 - 8); x1 = Math.min(W - 1, x1 + 8); y1 = Math.min(H - 1, y1 + 8);  // la altura de la sierra depende de lo que tiene cerca
  }
  layout();
  for (const w of digs.values()) if (w.dry && w.x1 >= x0 * GX && w.x0 < (x1 + 1) * GX && w.y1 >= y0 * GX && w.y0 < (y1 + 1) * GX) w.cut = w.cutSnow = w.bare = w.bareSnow = w.tops = w.edge = w.url = undefined;   // cambió la orilla: la piedra se recorta de nuevo
  if (fresh && grid) { syncDigs(grid, Infinity); syncPetals(grid); digsAt = performance.now(); stale.clear(); }        // lo cavado entra en la primera pintada
  paint(x0, y0, x1, y1, false);
  if (fresh) { snowAll(); return; }
  snowBox = snowBox ? [Math.min(x0, snowBox[0]), Math.min(y0, snowBox[1]), Math.max(x1, snowBox[2]), Math.max(y1, snowBox[3])] : [x0, y0, x1, y1];
}
// El manto entero de una vez, para que una isla nunca se abra con la nieve a medio pintar. Solo mira la parte nevada: el resto queda vacío.
function snowAll() {
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let i = 0; i < W * H; i++) if (soil[i] === B.frost || map.bio[i] === B.frost) { const x = i % W, y = (i / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  snowBox = null; staleSnow.clear();
  if (job?.white) job = null;
  if (x1 < 0) { snow = null; return; }
  if (snow?.width !== W * GX || snow.height !== H * GX) snow = canvasOf(W * GX, H * GX); else snow.getContext('2d').clearRect(0, 0, snow.width, snow.height);
  const m = 5;                                                 // paint tuerce los bordes: la nieve puede asomar hasta unas 4 casillas afuera de las suyas
  paint(Math.max(0, x0 - m), Math.max(0, y0 - m), Math.min(W - 1, x1 + m), Math.min(H - 1, y1 + m), true);
}
// El manto de la tierra nevada. Al abrir la isla ya está entero (snowAll); lo que cambia después se repinta de a franjas, unas pocas por
// cuadro, para no trabar. Sin tierra nevada en la isla devuelve null.
let frostMap = null, frostV = -1, frosty = false;
export function snowCanvas() {
  if (frostMap !== map || frostV !== map.version) { frostMap = map; frostV = map.version; frosty = map.bio.includes(B.frost); }
  if (!frosty) return null;
  if (snow?.width !== W * GX || snow.height !== H * GX) snowAll();        // la primera nieve que ponen con el pincel
  if (snowBox) { const [x0, y0, x1, y1] = snowBox, y = Math.min(y1, y0 + 9); paint(x0, y0, x1, y, true); snowBox = y < y1 ? [x0, y + 1, x1, y1] : null; }
  repaint(staleSnow, true);
  return snow;
}

function layout() {
  const { bio } = map, N = W * H, sea = new Uint8Array(N), todo = [];
  soil = new Uint8Array(N); soft = new Float32Array(N); lakeSide = new Uint8Array(N);
  for (let i = 0; i < N; i++) if (bio[i] < FIRST_LAND && (i < W || i >= N - W || i % W === 0 || i % W === W - 1)) { sea[i] = 1; todo.push(i); }   // el mar es el agua que llega al borde del mapa
  while (todo.length) { const i = todo.pop(), x = i % W; for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < N && !sea[j] && bio[j] < FIRST_LAND) { sea[j] = 1; todo.push(j); } }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, land = bio[i] >= FIRST_LAND; let s = 0, k = 0, lake = 0, near = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const j = clamp(y + b, 0, H - 1) * W + clamp(x + a, 0, W - 1), w = (a ? 1 : 2) * (b ? 1 : 2), l = bio[j] >= FIRST_LAND;
      s += l ? w : 0; k += w; if (!l) { if (sea[j]) lake--; else lake++; } else if (!near || (!a || !b)) near = footBiome(map, j);
    }
    soft[i] = 0.5 * (land ? 1 : 0) + 0.5 * s / k; lakeSide[i] = lake > 0 ? 1 : 0;
    soil[i] = land ? footBiome(map, i) : (lake > 0 || near === B.frost) && near ? near : B.beach;
  }
}

// Dibujitos que salpican el suelo. Cada cuadro de cw x ch puntos puede tener uno, corrido al azar. Devuelve la letra que toca en el punto.
const STAMPS = {
  tuft: ['l.l', 'dld', '.d.'], tuft2: ['.l..', 'ldl.', '.dd.'], blade: ['l', 'd'],
  leaf: ['ab', '.b'], leaf2: ['a'], leaf3: ['.a', 'bb'], twig: ['w...', '.ww.', '...w'],
  stone: ['.hl.', 'hllm', 'lmmd', '.dd.'], stone2: ['hl', 'md'], stone3: ['.hhl.', 'hllmm', 'lmmmd', '.dddd'], slab: ['.hhhl..', 'hlllmm.', 'lmmmmmd', '.ddddd.'],
  shell: ['ab', 'ba'], shell2: ['a'], star: ['.b.', 'bbb', 'b.b'], wood: ['.....B..B', '..BBBBBB.', 'BBwwwwww.', 'ww....w..'],
};
function stampAt(X, Y, cw, ch, s, odds, kinds) {
  const cx = Math.floor(X / cw), cy = Math.floor(Y / ch), q = hash(cx, cy, s);
  if (q >= odds) return null;
  const g = STAMPS[kinds[Math.floor(q / odds * kinds.length)]], x = X - cx * cw - Math.floor(hash(cx, cy, s + 1) * (cw - g[0].length + 1)), y = Y - cy * ch - Math.floor(hash(cx, cy, s + 2) * (ch - g.length + 1));
  const c = y >= 0 && y < g.length && x >= 0 ? g[y][x] : undefined;
  return c && c !== '.' ? c : null;
}
const sandy = sandyB;                                        // arena: ahí no cuelga el pasto
const STONES = [P.rock, P.red, P.redder, P.old];              // la roca según lo que le pasó: sana, con óxido, muy oxidada, colada vieja
const STONE_T = { h: 6, l: 5, m: 4, d: 2 };

// Lajas: la roca partida en caras planas de bordes rectos. id = cuál es (0-1), rim = 1 si el punto está en el borde que da a la
// luz, -1 si está en el que queda en sombra.
const slab = { id: 0, rim: 0 };
function slabAt(X, Y, s) {
  const CW = 13, CH = 9, cx = Math.floor(X / CW), cy = Math.floor(Y / CH);
  let d1 = 1e9, d2 = 1e9, ax = 0, ay = 0, bx = 0, by = 0, id = 0;
  for (let b = cy - 1; b <= cy + 1; b++) for (let a = cx - 1; a <= cx + 1; a++) {
    const x = (a + 0.1 + hash(a, b, s) * 0.8) * CW, y = (b + 0.1 + hash(a, b, s + 1) * 0.8) * CH, d = (x - X) ** 2 + ((y - Y) * 1.4) ** 2;
    if (d < d1) { d2 = d1; bx = ax; by = ay; d1 = d; ax = x; ay = y; id = hash(a, b, s + 2); } else if (d < d2) { d2 = d; bx = x; by = y; }
  }
  const vx = bx - ax, vy = (by - ay) * 1.4, far = (d2 - d1) / 2 / (Math.hypot(vx, vy) || 1);             // distancia al borde con la laja vecina
  slab.id = id; slab.rim = far > 0.95 ? 0 : vx + vy * 1.3 > 0 ? -1 : 1;
  return slab;
}

// Las piedras sueltas: el mismo terreno que sube, con su corte adelante y su tapa, y cascotes alrededor. Dejan marcado en vein qué
// veta corre por cada punto de roca. loose: es una piedra y no la sierra (el paredón de abajo no se estira).
function outcrops(OX, OY, bw, bh, level, mass, shore, wall, wallH, loose, vein, veinT) {
  for (const w of digs.values()) {
    if (!w.p.kind || w.p.kind === 4 || w.x1 < OX || w.x0 >= OX + bw || w.y1 < OY || w.y0 >= OY + bh) continue;
    const { p } = w, hx = 11 + p.wear * 2, base = level[clamp(Math.floor(p.foot) - OY, 0, bh - 1) * bw + clamp(Math.floor(p.cx) - OX, 0, bw - 1)];
    for (let Y = Math.max(OY, w.y0); Y <= Math.min(OY + bh - 1, w.y1); Y++) for (let X = Math.max(OX, w.x0); X <= Math.min(OX + bw - 1, w.x1); X++) {
      const o = (Y - OY) * bw + X - OX, d = ((X - p.cx) / hx) ** 2 + ((Y - p.foot + 1) / 5.5) ** 2;
      if (d < 1 && !level[o]) mass[o] = Math.max(mass[o], 0.42 + p.wear * 0.08 - d * 0.16);
    }
    for (const cols of cropOf(p)) for (const [X, [foot, high, back]] of cols) {
      if (X < OX || X >= OX + bw) continue;
      for (let k = 1; k <= back; k++) {
        const Y = foot - k, o = (Y - OY) * bw + X - OX;
        if (Y < OY || Y >= OY + bh || shore[o] < DRY) continue;
        loose[o] = 1; mass[o] = 0.8;
        if (k <= high) { wall[o] = high - k + 1; wallH[o] = high; level[o] = base; } else { wall[o] = 0; level[o] = base + 1; }
      }
    }
  }
  for (const w of digs.values()) {
    if (w.p.kind !== 2 && w.p.kind !== 3 && w.p.kind !== 5) continue;
    for (let Y = Math.max(OY, w.y0); Y <= Math.min(OY + bh - 1, w.y1); Y++) for (let X = Math.max(OX, w.x0); X <= Math.min(OX + bw - 1, w.x1); X++) {
      const o = (Y - OY) * bw + X - OX; if (!level[o] && !loose[o]) continue;
      const m = seamAt(w.p, X, Y); if (m) { vein[o] = m; veinT[o] = seamTone(); }
    }
  }
}

// El desierto en un punto. Tres suelos que se funden: dunas (la cara del viento sube suave y la otra cae en sombra, con la cresta
// torcida que nace y se pierde), pedregal (la arena voló y quedaron las piedras) y barro partido donde alguna vez hubo agua.
// ¿Es tierra de desierto, contando las piedras sueltas y el oasis? El borde se mueve un poco para que no se vean las casillas.
function warmAt(X, Y, s) {
  const x = clamp((X + (vnoise(X / 5, Y / 5, s + 145) - 0.5) * 9) >> 3, 0, W - 1), y = clamp((Y + (vnoise(X / 5, Y / 5, s + 146) - 0.5) * 9) >> 3, 0, H - 1);
  return map.oasis?.[y * W + x] > 0 || map.bio[y * W + x] === B.desert ;
}
// ¿Es tierra nevada? Con el mismo borde movido.
function frostAt(X, Y, s) {
  return map.bio[clamp((Y + (vnoise(X / 5, Y / 5, s + 146) - 0.5) * 9) >> 3, 0, H - 1) * W + clamp((X + (vnoise(X / 5, Y / 5, s + 145) - 0.5) * 9) >> 3, 0, W - 1)] === B.frost;
}
function desertAt(X, Y, s, t, shade, fine, m) {
  const R = P.soil[B.desert], zone2 = vnoise(X / 70, Y / 52, s + 140) + (vnoise(X / 9, Y / 7, s + 141) - 0.5) * 0.12, sea = clamp((zone2 - 0.36) * 7, 0, 1) * clamp(0.35 + m * 1.1, 0, 1);
  if (sea > 0.02) {
    const long = vnoise(X / 38, Y / 26, s + 142), u = (Y * 0.92 + X * 0.3 + (long - 0.5) * 46 + (vnoise(X / 11, Y / 9, s + 143) - 0.5) * 5) / 23, f = u - Math.floor(u);
    const tall = sea * clamp((vnoise(X / 24 + Math.floor(u) * 7.3, Math.floor(u) * 3.1, s + 144) - 0.26) * 3.2, 0, 1), crest = 0.7;
    let d = f < crest ? -0.35 + f / crest * 1.75 : f < crest + 0.05 ? 2.6 : -2.5 + (f - crest - 0.05) / 0.25 * 2.1;
    if (f < crest - 0.06 && tall > 0.15) { const w = Math.sin((Y + X * 0.42 + (vnoise(X / 8, Y / 8, s + 145) - 0.5) * 7) * 1.7); d += w > 0.78 ? 0.55 : w < -0.8 ? -0.5 : 0; }   // las ondas chicas que dibuja el viento
    t += d * tall;
  }
  if (sea < 0.55) {
    const clay = vnoise(X / 21, Y / 15, s + 146) + (vnoise(X / 6, Y / 5, s + 147) - 0.5) * 0.16;
    if (clay > 0.71 && m > 0.35) {                                         // barro partido: placas claras con la grieta en sombra
      const pl = slabAt(X * 1.35, Y * 1.35, s + 148);
      return P.clay[clamp(Math.round(pl.rim ? (pl.rim < 0 ? 0 : 3.4) : 2.1 + (pl.id - 0.5) * 1.5 - shade), 0, 4)];
    }
    const c = stampAt(X, Y, 7, 6, s + 149, 0.1 + (0.55 - sea) * 0.5 * clamp((vnoise(X / 17, Y / 13, s + 150) - 0.35) * 3, 0, 1), ['stone2', 'leaf2', 'stone2', 'stone', 'leaf2']);
    if (c) return P.gravel[clamp((STONE_T[c] ?? 4) - (shade > 1 ? 1 : 0) - 1, 0, 5)];
    t += (vnoise(X / 5, Y / 3.6, s + 151) - 0.5) * 1.5 - (0.55 - sea) * 0.7 + (fine > 0.8 ? -0.8 : 0);
  }
  return R[clamp(Math.round(t), 0, 6)];
}

// La tierra radiactiva: ceniza apelmazada que se partió en placas, con manchones de musgo amarillento y charcos secos oscuros.
function wasteAt(X, Y, s, t, shade, fine, m) {
  const moss = vnoise(X / 19, Y / 14, s + 160) + (vnoise(X / 5, Y / 4, s + 161) - 0.5) * 0.34, dark = vnoise(X / 24 + 40, Y / 17, s + 162) + (vnoise(X / 6, Y / 5, s + 163) - 0.5) * 0.2;
  if (moss > 0.67) return P.sick[clamp(Math.round(2 + (moss - 0.75) * 5 + (vnoise(X / 2.6, Y / 2.2, s + 164) - 0.5) * 2.4 - shade), 0, 4)];
  const pl = slabAt(X * 0.9, Y * 0.9, s + 165), crack = m > 0.3 && vnoise(X / 26, Y / 20, s + 166) > 0.36;
  t += (vnoise(X / 6, Y / 4.6, s + 167) - 0.5) * 1.6 + (moss > 0.62 ? -1 : 0) - (dark > 0.64 ? 1.2 : 0) + (crack ? (pl.id - 0.5) * 0.9 : 0);
  if (crack && pl.rim) t += pl.rim < 0 ? -1.7 : 0.7;
  return P.soil[B.waste][clamp(Math.round(t), 0, 5)];
}

const around = (a, x, y) => { for (let v = Math.max(0, y - 1); v <= Math.min(H - 1, y + 1); v++) for (let u = Math.max(0, x - 1); u <= Math.min(W - 1, x + 1); u++) if (a[v * W + u]) return true; return false; };
// Cuánto campo hay en un punto, con el borde torcido. El trigo (wheat.js) usa la misma cuenta y por eso llena justo la tierra arada.
export const plowAt = (a, W, H, fx, fy, s) => lerpArr(a, W, H, fx + (vnoise(fx * 1.5, fy * 1.5, s + 100) - 0.5) * 0.55 + (vnoise(fx * 4, fy * 4, s + 101) - 0.5) * 0.3, fy + (vnoise(fx * 1.5, fy * 1.5, s + 102) - 0.5) * 0.55 + (vnoise(fx * 4, fy * 4, s + 103) - 0.5) * 0.3);
// Cuánto le sacaron a la roca en un punto (desde 0,5 es hueco): junta las casillas picadas de alrededor, así dos vecinas son una sola cantera.
function pitAt(q, X, Y, s) {
  const x = (X + 0.5 + (vnoise(X / 3.4, Y / 3.4, s + 131) - 0.5) * 3.4) / GX - 0.5, y = (Y + 0.5 + (vnoise(X / 3.4, Y / 3.4, s + 132) - 0.5) * 2.8) / GX - 0.5, x0 = Math.floor(x), y0 = Math.floor(y), a = x - x0, b = y - y0;
  const at = (i, j) => { const n = i < 0 || j < 0 || i >= W || j >= H ? 0 : q[j * W + i]; return n ? 0.55 + n * 0.14 : 0; };
  return (at(x0, y0) * (1 - a) + at(x0 + 1, y0) * a) * (1 - b) + (at(x0, y0 + 1) * (1 - a) + at(x0 + 1, y0 + 1) * a) * b;
}
const TILLED_AT = 0.4;                                    // desde cuánta tierra arada alrededor el punto es surco (un poco afuera de la casilla)

const count = new Float32Array(BIOMES.length), LAST = BIOMES.length - 1;
// Pinta un pedazo del suelo de una vez.
function paint(...box) { const g = painting(...box); while (!g.next().done); }
// Lo mismo, de a pocas filas: se puede dejar por la mitad y seguir en el cuadro que viene (repaint). Hasta que termina no se ve nada nuevo.
function* painting(tx0, ty0, tx1, ty1, white, PAD = PAD_ROCK) {
  const { elev, seed } = map, s = seed ?? 1, OX = tx0 * GX - PAD, OY = ty0 * GX - PAD, bw = (tx1 - tx0 + 1) * GX + PAD * 2, bh = (ty1 - ty0 + 1) * GX + PAD * 2;
  const kind = new Uint8Array(bw * bh), other = new Uint8Array(bw * bh), level = new Uint8Array(bw * bh), rh = new Float32Array(bw * bh), mass = new Float32Array(bw * bh), edge = new Float32Array(bw * bh).fill(1), cone = new Uint8Array(bw * bh), tilt = new Float32Array(bw * bh), shore = new Float32Array(bw * bh).fill(1), lie = new Float32Array(bw * bh), field = new Float32Array(bw * bh), marked = new Uint8Array(bw * bh);
  // 1. Qué hay en cada punto
  for (let y = 0; y < bh; y++) { yield; for (let x = 0; x < bw; x++) {
    const X = clamp(OX + x, 0, W * GX - 1), Y = clamp(OY + y, 0, H * GX - 1), fx = (X + 0.5) / GX, fy = (Y + 0.5) / GX, tx = X >> 3, ty = Y >> 3, o = y * bw + x;
    // cuánta tierra hay (la misma curva que usa la orilla del agua)
    const L = landAt(X, Y);
    shore[o] = L;
    if (L < 0.3) continue;                                              // agua: la tapa water.js
    lie[o] = lerpArr(elev, W, H, fx, fy);
    // el suelo: el bioma que más pesa entre las casillas de alrededor, con el lugar torcido para que no se noten los cuadrados
    const wx = fx + (vnoise(fx / 4.5, fy / 4.5, s + 47) - 0.5) * 2.8 + (vnoise(fx / 1.7, fy / 1.7, s + 41) - 0.5) * 1.7 + (vnoise(fx * 2.3, fy * 2.3, s + 42) - 0.5) * 0.75, wy = fy + (vnoise(fx / 4.5, fy / 4.5, s + 48) - 0.5) * 2.8 + (vnoise(fx / 1.7, fy / 1.7, s + 43) - 0.5) * 1.7 + (vnoise(fx * 2.3, fy * 2.3, s + 44) - 0.5) * 0.75;
    const cx = Math.floor(wx), cy = Math.floor(wy), ax = wx - cx, ay = wy - cy, i0 = soil[clamp(cy, 0, H - 1) * W + clamp(cx, 0, W - 1)];
    let same = true;
    count.fill(0);
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const k = soil[clamp(cy + b, 0, H - 1) * W + clamp(cx + a, 0, W - 1)]; if (k !== i0) same = false;
      const ux = a < 0 ? (1 - ax) ** 2 / 2 : a ? ax * ax / 2 : 0.5 + ax - ax * ax, uy = b < 0 ? (1 - ay) ** 2 / 2 : b ? ay * ay / 2 : 0.5 + ay - ay * ay;
      count[k] += ux * uy;
    }
    let k = i0, k2 = i0, m = 1;
    if (!same) { k = B.beach; for (let q = B.beach; q <= LAST; q++) if (count[q] > count[k]) k = q; k2 = k === B.beach ? B.savanna : B.beach; for (let q = B.beach; q <= LAST; q++) if (q !== k && count[q] > count[k2]) k2 = q; m = count[k] - count[k2]; }
    if (L < (k === B.frost ? 0.5 : 0.62) && !lakeSide[ty * W + tx] && L + (vnoise(fx * 1.4, fy * 1.4, s + 45) - 0.5) * 0.14 < 0.6) { k = B.beach; m = 1; }   // junto al mar siempre hay una franja de arena
    kind[o] = k; other[o] = k2; edge[o] = m;
    // campos: cuánta tierra arada hay alrededor, con el borde torcido y las esquinas redondeadas
    if (fields.size && around(till, tx, ty)) field[o] = plowAt(till, W, H, fx, fy, s);
    marked[o] = zone[ty * W + tx];
    if (nearRock(map, tx, ty)) {
      const r = mass[o] = rockMass(map, fx, fy);
      if (r > 0.5 && L > 0.5) {
        let rise = 0;
        const h = rh[o] = rockHeight(map, seaLvl, fx, fy);
        for (const v of map.volcanoes ?? []) {                            // el volcán: la misma roca, que se levanta por escalones hasta el cráter
          const dx = fx - v.x - 0.5, dy = fy - v.y - 0.5; if (Math.abs(dx) > 14 || dy < -3 || dy > 14) continue;
          const c = coneShape(dx, dy, coneSeed({ map }, v));
          if (c.up > 0) { rise = c.up * 5.2; rh[o] = h + c.up * 1.4; tilt[o] = c.side * Math.min(1, c.up * 2.5); }
          cone[o] = c.old > 0.35 + (vnoise(fx * 3, fy * 3, s + 47) - 0.5) * 0.5 ? 3 : c.up > 0 && c.red > 0.62 ? 2 : c.up > 0 && c.red > 0.3 ? 1 : 0;
        }
        level[o] = rise ? 1 + Math.floor(Math.min(1.2, h) + rise) : stepOf(h, fx, fy, s);
      }
    }
  } }
  yield;
  dropChips(level, mass, bw, bh);
  // Lo que cavaron y pisaron: material, tono y cuánto se levanta el suelo en cada punto
  const mat = new Uint8Array(bw * bh), tone = new Float32Array(bw * bh), lift = new Float32Array(bw * bh);
  const road = roadsOf && roadsOf.map === map ? roadsIn(roadsOf, stoneRoad, OX, OY, bw, bh, s) : null;
  if (road) for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const r = road(OX + x, OY + y); if (r.m) { mat[y * bw + x] = r.m; tone[y * bw + x] = r.t; } }
  for (const w of digs.values()) {
    for (let Y = Math.max(OY, w.y0); Y <= Math.min(OY + bh - 1, w.y1); Y++) for (let X = Math.max(OX, w.x0); X <= Math.min(OX + bw - 1, w.x1); X++) {
      const r = digAt(w, X, Y, white), o = (Y - OY) * bw + X - OX;
      if (r.m) { mat[o] = r.m; tone[o] = r.t; } else if (r.body) mat[o] = 0;
      if (r.lift) lift[o] = r.lift;
    }
  }
  yield;
  const wall = new Uint8Array(bw * bh), wallH = new Uint8Array(bw * bh);
  caveWalls(map, crags, OX, OY, bw, bh, level, mass, shore, wall, wallH);
  yield;
  const loose = new Uint8Array(bw * bh), vein = new Uint8Array(bw * bh), veinT = new Float32Array(bw * bh);
  outcrops(OX, OY, bw, bh, level, mass, shore, wall, wallH, loose, vein, veinT);
  yield;
  // Las cuestas (world/height.js): por ahí el escalón se gastó y se puede subir
  const ramp = new Uint8Array(bw * bh), rampT = new Float32Array(bw * bh);
  for (const r of map.ramps ?? []) {
    if (r.x1 < OX || r.x0 >= OX + bw || r.y1 < OY || r.y0 >= OY + bh) continue;
    let len = 0; for (let n = 1; n < r.p.length; n++) len += Math.hypot(r.p[n][0] - r.p[n - 1][0], r.p[n][1] - r.p[n - 1][1]);
    for (let Y = Math.max(OY, r.y0); Y <= Math.min(OY + bh - 1, r.y1); Y++) for (let X = Math.max(OX, r.x0); X <= Math.min(OX + bw - 1, r.x1); X++) {
      const { d, t } = slopeAt(r, X + 0.5, Y + 0.5), o = (Y - OY) * bw + X - OX, up = r.up < 0 ? 1 - t / len : t / len, end = Math.max(0, -t, t - len);   // up: 0 abajo, 1 arriba
      const wide = RAMP_R + 0.6 + (0.5 - clamp(up, 0, 1)) * 2.4 + (vnoise(X / 3.2, Y / 3.2, s + 121) - 0.5) * 3 - end * 0.5;            // abajo se abre en abanico y en las puntas se pierde
      if (d > wide || shore[o] < 0.55 || end > 7) continue;
      ramp[o] = d > wide - 1.1 || end > 4 ? 2 : 1; rampT[o] = t - d * d * 0.09 * (r.up < 0 ? -1 : 1);
    }
  }
  // La cantera: 1 es piso; 2, 3 y 4, el corte del fondo (de abajo hacia arriba); 5, el filo de luz de encima
  const pit = new Uint8Array(bw * bh), quarry = roadsOf?.map === map ? roadsOf.quarry : null;
  if (quarry) {
    const near = new Uint8Array(W * H); let any = false;
    for (let ty = Math.max(0, (OY >> 3) - 1); ty <= Math.min(H - 1, ((OY + bh) >> 3) + 1); ty++) for (let tx = Math.max(0, (OX >> 3) - 1); tx <= Math.min(W - 1, ((OX + bw) >> 3) + 1); tx++) if (quarry[ty * W + tx]) { any = true; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const x = tx + a, y = ty + b; if (x >= 0 && y >= 0 && x < W && y < H) near[y * W + x] = 1; } }
    if (any) {
      for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const X = OX + x, Y = OY + y; if (X >= 0 && Y >= 0 && X < W * GX && Y < H * GX && near[(Y >> 3) * W + (X >> 3)] && !loose[y * bw + x] && !ramp[y * bw + x] && pitAt(quarry, X, Y, s) > 0.5) pit[y * bw + x] = 1; }
      for (let y = bh - 5; y >= 1; y--) for (let x = 0; x < bw; x++) {       // el corte: las tres primeras filas contra la roca de atrás
        const o = y * bw + x; if (pit[o] !== 1 || pit[o - bw] || mass[o - bw] < 0.3) continue;
        pit[o - bw] = 5; for (let n = 0; n < 3; n++) if (pit[o + n * bw] === 1) pit[o + n * bw] = 4 - n; else break;
      }
    }
  }
  // 2. Pintarlo
  const cw = bw - PAD * 2, chh = bh - PAD * 2, cv = white ? snow : ground, ctx = cv.getContext('2d'), img = ctx.createImageData(cw, chh), px = new Uint32Array(img.data.buffer);
  for (let y = PAD; y < bh - PAD; y++) { yield; for (let x = PAD; x < bw - PAD; x++) {
    const o = y * bw + x, L = shore[o];
    if (L < 0.3) { if (!white) px[(y - PAD) * cw + x - PAD] = P.soil[B.beach][2]; continue; }
    const X = OX + x, Y = OY + y, q = level[o], k = kind[o], out = (y - PAD) * cw + x - PAD;
    if (white && k !== B.frost && !((q || loose[o]) && frostAt(X, Y, s))) continue;                                // la nieve cuaja solo en su bioma y en la roca que haya adentro
    const big = vnoise(X / 26, Y / 26, s + 50), mid = vnoise(X / 7, Y / 7, s + 51), fine = noiseAt(X * 1.7 + 11, Y * 1.7);
    // ¿Hay un escalón más alto justo al norte? Entonces este punto es su paredón (o la sombra que deja al pie).
    let up = 0, step = 0;
    const tall = tallAt(X, s);
    if (q || mass[o] > 0) for (let n = 1; n < 12; n++) { const v = level[o - n * bw]; if (v > q) { if (!loose[o - n * bw]) { up = n; step = v - q; } break; } }
    const cave = wall[o] > 0; if (cave) { up = wall[o]; step = 1; }
    const H1 = cave ? wallH[o] : Math.min(10, tall + (step - 1) * 3), face = up && up <= H1, foot = up && !face && up <= H1 + 3 || !cave && (wall[o - bw] || wall[o - 2 * bw]) > 0;
    const cast = !face && (level[o - 1] > q || level[o - 2] > q || level[o - 1 - bw] > q || level[o - 2 - bw] > q || level[o - 3 - bw * 2] > q);  // la sombra hacia el este
    const ink = (t, lo, hi) => (vein[o] ? VEIN[vein[o]][clamp(Math.round(t + veinT[o]), 0, 6)] : STONES[loose[o] && roadsOf?.basalt?.[(Y >> 3) * W + (X >> 3)] ? 3 : cone[o]][clamp(Math.round(t), lo, hi)]);
    if (mat[o] === DIG.GLASS) { if (!white) px[out] = P.glass[clamp(Math.round(tone[o]), 0, 6)]; continue; }
    if (ramp[o]) {
      // cuesta: escalones bajos de roca gastada, con tierra pisada y cascajo entre uno y otro
      const g = (rampT[o] + (vnoise(X / 5, Y / 5, s + 123) - 0.5) * 4 + 60) % 4.4, dirt = vnoise(X / 4.5, Y / 3.5, s + 124) + (fine - 0.5) * 0.35 > 0.22, rim = ramp[o] === 2;
      if (rim && !q && fine > 0.56) { /* el borde se deshace en el pasto */ } else {
        let t = 4.3 + (big - 0.5) * 0.5 + (fine - 0.5) * 0.7 + (g < 1 ? 1.1 : g > 3.5 ? -1.5 : 0);
        if (rim && q) t += ramp[o - 1] && ramp[o - bw] ? -1.2 : 0.6;                  // el canto: luz a la izquierda, sombra a la derecha
        if (!ramp[o - 1] && level[o - 1] > q) t -= 1;
        if (white) { if (g > 3.5 || (dirt && fine > 0.55)) continue; px[out] = P.snow[clamp(Math.round(t - 0.8), 0, 4)]; continue; }
        px[out] = (dirt && !rim ? P.scree : P.rock)[clamp(Math.round(t), 1, 6)]; continue;
      }
    }
    if (pit[o] && (!face || pit[o] === 5) && !cave && L > 0.57) {
      // cantera: el corte parado en sombra, con las marcas del pico, y un piso parejo de roca recién partida con polvo y cascotes
      const c = pit[o], mark = hash(X, 3, s + 133);
      if (c === 5) { px[out] = white ? P.snow[4] : P.rock[6]; continue; }
      if (c > 1) { if (white && c === 2 && fine > 0.5) px[out] = P.snow[1]; else px[out] = P.rock[clamp(Math.round((c === 4 ? 1.7 : c === 3 ? 1.2 : 0.7) + (mark < 0.3 ? -0.8 : mark > 0.75 ? 0.7 : 0)), 0, 2)]; continue; }
      const under = pit[o - bw] > 1 && pit[o - bw] < 5, west = !pit[o - 1], south = !pit[o + bw];
      let t = 4.7 + (big - 0.5) * 0.6 + (mid - 0.5) * 0.9 - (under || west ? 1.5 : 0) - (foot || cast ? 1.2 : 0) + (south && mass[o] > 0.4 ? 0.9 : 0);
      const chip = stampAt(X, Y, 6, 5, s + 134, 0.34, ['stone2', 'stone3', 'stone2']);
      if (white) { if (chip === 'm' || chip === 'd') px[out] = P.rock[2]; else px[out] = P.snow[clamp(Math.round(t - 2.2), 0, 3)]; continue; }
      if (chip) { px[out] = P.rock[clamp(STONE_T[chip], 0, 6)]; continue; }
      px[out] = (vnoise(X / 5, Y / 4, s + 135) > 0.45 ? P.scree : P.rock)[clamp(Math.round(t), 1, 6)]; continue;
    }
    if (face) {
      // paredón: columnas de roca partidas por grietas; arriba agarra luz y abajo se hunde en la sombra
      const bend = X + (vnoise(X / 9, Y / 6, s + 53) - 0.5) * 6, col = vnoise(bend / 2.6, Y / 16, s + 54), colL = vnoise((bend - 1) / 2.6, Y / 16, s + 54), v = up / H1;
      // Tres valores que no se mezclan: la tapa clara, el paredón oscuro y el filo de luz entre los dos. Así se lee como pared y no
      // como una bajada, también de noche. Las vetas van paradas; nada de pasto en el medio, que parecía piso.
      let t = 1.85 + clamp((col - colL) * 8, -1.1, 1) + (col - 0.5) * 1.1 - v * 1.05 + (fine - 0.5) * 0.4;
      if (col < 0.2) t = Math.min(t, 0.6);
      if (H1 > 5 && up === Math.round(H1 * 0.5 + (vnoise(X / 6, 3, s + 55) - 0.5) * 3) && vnoise(X / 4, Y / 9, s + 56) > 0.5) t -= 1.2;  // una capa que asoma
      if (up >= H1) t -= 0.8;
      if (!loose[o]) t = up === 1 ? 3 : Math.min(t, 2.4);
      if (loose[o]) t += 1.9 - v * 0.4 + (up === 1 ? 0.9 : 0);                                    // un corte bajito no llega a hundirse en la sombra
      if (white && loose[o] && k === B.frost) { px[out] = P.snow[up === 1 ? 3 : up < H1 * 0.6 ? 1 : 0]; continue; }     // un corte bajito queda tapado: se ve por la sombra
      if (white) { if (up === 1 || (t > 2.7 && fine > 0.56)) px[out] = P.snow[up === 1 ? 3 : 2]; continue; }
      t += lift[o] * 0.6 - tilt[o] * 0.7;
      px[out] = ink(t, 0, 5);
      if (loose[o] && !q && !sandy(k) && up > H1 - hash(X, 7, s + 114) * 1.9 && H1 > 2) { px[out] = P.soil[k][up >= H1 ? 1 : 2]; continue; }   // el pasto crece contra el pie
      if (!vein[o] && q < 3 && up > 1 && (loose[o] || up < 4) && vnoise(X / 4, Y / 3.2, s + 58) + (fine - 0.5) * 0.12 > 0.78 + v * 0.1 + (loose[o] ? 0.1 : 0)) px[out] = P.moss[k][clamp(Math.round(t) - 1, 0, 5)];
      continue;
    }
    if (q) {
      // repisa: lajas con luz de arriba a la izquierda
      const h = rh[o], gx = h - (rh[o - 2] || h), gy = h - (rh[o - 2 * bw] || h), pl = slabAt(X, Y, s + 90), cut = vnoise(X / 10, Y / 10, s + 57) > 0.4;
      const lipS = level[o + bw] < q || wall[o + bw] === 1, lipE = level[o + 1] < q, lipW = level[o - 1] < q, lipN = level[o - bw] < q;
      let t = 3.5 + Math.min(q, 5) * 0.36 + clamp((gx + gy * 0.8) * 5, -0.6, 0.5) + (pl.id - 0.5) * 0.8 + (big - 0.5) * 0.6;   // cuanto más alta, más clara
      if (cut && pl.rim) t += pl.rim < 0 ? -0.9 : 0.5;
      if (foot || cast) t -= 1.7;
      if (!loose[o]) t = Math.max(t, foot || cast ? 2 : 3);
      t += lift[o];
      if (lipS || lipW) t = loose[o] ? Math.max(t, 4.4) + (lipW ? 0.3 : 0.1) : Math.max(t, 5.6) + 0.4; else if (lipE) t -= 0.9; else if (lipN) t += 0.4;
      const sn = snowMass(map, (X + 0.5) / GX + (vnoise(X / 12, Y / 12, s + 91) - 0.5) * 2.6, (Y + 0.5) / GX + (vnoise(X / 12, Y / 12, s + 92) - 0.5) * 2.6) + (mid - 0.5) * 0.7 + (vnoise(X / 3.5, Y / 3, s + 93) - 0.5) * 0.45 + (pl.id - 0.5) * 0.2 + (h - 1.1) * 0.3;
      if (white || (sn > 0.52 && !tilt[o])) {                                // (en el volcán la roca está tibia: solo cuaja la de la tierra nevada)
        const w = 2.7 + clamp((gx + gy * 0.8) * 9, -1.4, 1.2) + (big - 0.5) * 0.8 + (lipS || lipW ? 0.9 : 0) - (foot || cast ? 1.5 : 0) - (sn < 0.58 && !white ? 0.8 : 0);
        px[out] = P.snow[clamp(Math.round(w), 0, 4)]; continue;
      }
      const turf = (2.4 - q) * 0.2 + (big - 0.5) * 0.7 + (mid - 0.5) * 0.75 + (0.62 - mass[o]) * 0.5 - (loose[o] ? 0.16 : 0);   // el pasto trepa por las repisas bajas
      if (turf > 0.3 && !lipS && !vein[o]) { px[out] = turf < 0.335 ? P.moss[k][clamp(Math.round(t) - 1, 0, 5)] : P.soil[k][clamp(Math.round(t - 0.8 + (fine - 0.5)), 0, 5)]; continue; }
      px[out] = ink(t - tilt[o] * 0.8, 1, 6);
      continue;
    }

    // suelo. La luz: lomas grandes del mapa, ondulaciones chicas y manchones
    const dune = (vnoise(X / 13 + 0.16, Y / 9 + 0.2, s + 59) - vnoise(X / 13, Y / 9, s + 59)) * 1.1;
    const a = lie[o - 4 * bw - 4]; let hill = a ? clamp((lie[o] - a) * 26, -0.9, 0.8) : 0;
    const R0 = P.soil[k]; hill += lift[o];
    let shade = 0;
    if (foot || cast) shade = 1.5; else if (up && up <= H1 + 4 && fine > 0.45) shade = 0.8;
    // campo arado: surcos con el lomo al sol y el fondo en sombra, un poco torcidos, con terrones
    const plowed = field[o] > TILLED_AT && L > 0.57;
    if (plowed) {
      const over = n => field[o - n * bw] <= TILLED_AT, blades = hash(X, Y - (over(1) ? 1 : over(2) ? 2 : over(3) ? 3 : 0), s + 104) * 3.2;
      const top = over(1) ? 1 : over(2) ? 2 : over(3) ? 3 : 0;
      const crest = Math.cos((Y + (vnoise(X / 11, Y / 14, s + 105) - 0.5) * 2.2 - 0.4) * Math.PI / 2), crumb = hash(X, Y, s + 110) - 0.5, lump = vnoise(X / 2.6, Y / 2, s + 111) - 0.5;   // crest: 1 en el lomo, -1 en el fondo
      if (white) {                                                       // la nieve se junta en los surcos y los terrones del lomo asoman
        if (crest * 0.5 + crumb * 0.5 + lump * 1.3 + (mid - 0.5) * 0.9 < 0.3) px[out] = P.snow[clamp(Math.round(2.9 + crest * 0.7 + lump - (shade > 1 || top === 1 ? 1 : 0)), 0, 4)];
        continue;
      }
      if (top && top <= blades) { px[out] = P.soil[k][top + 1 > blades ? 1 : 2]; continue; }                  // el pasto cuelga sobre el borde
      let t = 2.5 + crest * 1.5 + crumb * 1.1 + lump * 1.5 + (big - 0.5) * 0.8 + hill * 0.5 - shade;
      if (top && top <= blades + 1.5) t -= 1.4; else if (field[o - 1] <= TILLED_AT) t -= 1;                   // sombra del pasto, que está más alto
      if (field[o + bw] <= TILLED_AT) t = Math.max(t, 3.4); else if (field[o + 1] <= TILLED_AT) t += 0.6;     // el canto que mira a la luz
      const clod = stampAt(X, Y, 6, 5, s + 107, 0.3, ['leaf2', 'stone2', 'leaf2']);                          // terrones
      if (clod) t += clod === 'd' || clod === 'm' ? -0.9 : 1;
      if (rained) t -= 1.3;
      px[out] = P.till[k][clamp(Math.round(t), 0, 5)]; continue;
    }
    const d = mat[o] & 31, raised = mat[o] & UP;
    if (d === DIG.BROOK) { px[out] = P.brook[clamp(Math.round(tone[o]), 0, 4)]; continue; }
    if (d && L > 0.57) {
      if (white) {                                                       // la nieve lo tapa; quedan el hueco y la tierra más pisada
        const bare = d === DIG.HOLE || d === DIG.ROOT || (d === DIG.TURF ? 0.95 : d === DIG.STRAW ? 0.62 : d === DIG.TRAIL ? 0.5 : d >= DIG.DIRT ? 0.42 : d === DIG.WET ? 0.55 : 0.68) < vnoise(X / 3, Y / 2.4, s + 113) + (fine - 0.5) * 0.3;
        if (!bare) px[out] = P.snow[clamp(Math.round(tone[o] * 0.7 + 0.9 - shade * 0.8), 0, 4)];
        continue;
      }
      const crumbly = d !== DIG.TURF && (d === DIG.EARTH || d === DIG.WET || d >= DIG.DIRT);
      if (crumbly && !raised && !sandy(k)) {                                      // el pasto del borde cuelga sobre la tierra
        const grassy = n => !mat[o - n * bw] || mat[o - n * bw] === DIG.TURF, top = grassy(1) ? 1 : grassy(2) ? 2 : 0, blades = hash(X, Y - top, s + 104) * 2.7;
        if (top && top <= blades) { px[out] = R0[clamp(Math.round((top + 1 > blades ? 1 : 2) + lift[o - top * bw] * 0.4), 0, 5)]; continue; }
      }
      let t = tone[o] - shade * 0.8 + (big - 0.5) * 0.6 - (crumbly && !raised && !mat[o - 1] && d !== DIG.TRAIL ? 0.8 : 0);
      if (rained && crumbly) t -= 0.8;
      const pal = d === DIG.HOLE ? P.hole : d === DIG.TURF ? P.turf[k] : d === DIG.STRAW ? P.straw : d === DIG.ROOT ? P.root : d === DIG.BONE ? P.bone : d === DIG.WET ? P.wet[k] : d === DIG.TRAIL ? P.trail[k] : d === DIG.STONE || d === DIG.PEBBLE ? P.cobble : P.dig[k];
      px[out] = pal[clamp(Math.round(d === DIG.HOLE || d === DIG.ROOT || d === DIG.BONE ? tone[o] : t), d === DIG.STONE ? 2 : 0, pal.length - 1)]; continue;
    }
    const talus = mass[o] > 0.26 ? (mass[o] - 0.22) * 1.5 + (up ? 0.12 : 0) : 0;                              // piedras caídas al pie de la sierra
    const rockBit = talus ? stampAt(X, Y, 7, 6, s + 60, clamp(talus, 0, 0.6), ['stone2', 'stone', 'stone2', 'stone3', 'stone']) : null;
    if (white) {
      if (rockBit === 'm' || rockBit === 'd') continue;
      if (vnoise(X / 9, Y / 9, s + 61) + (fine - 0.5) * 0.25 < (k === B.forest ? 0.2 : 0.15)) continue;      // algún claro de tierra
      if (!lakeSide[clamp(Y >> 3, 0, H - 1) * W + clamp(X >> 3, 0, W - 1)] && L < 0.62 + (mid - 0.5) * 0.2) continue;                        // la ola se lleva la nieve de la orilla
      const w = 3.1 + hill * 1.2 + (dune > 0.06 ? -0.8 : dune < -0.07 ? 0.8 : 0) + (big - 0.5) * 0.9 - shade * 0.9;
      px[out] = P.snow[clamp(Math.round(w), 0, 4)]; continue;
    }
    if (rockBit) { px[out] = P.rock[clamp(STONE_T[rockBit] - (shade > 1 ? 1 : 0), 0, 6)]; continue; }

    if (field[o] > 0.13 && hash(X, Y, s + 108) < (field[o] - 0.1) * 0.75 && L > 0.6) { px[out] = P.till[k][clamp(Math.round(2.6 + (fine - 0.5) * 3 - shade - (rained ? 1 : 0)), 0, 5)]; continue; }   // terrones que saltaron afuera
    const R = R0;
    // Borde del pasto sobre la arena o la tierra: filo que cuelga, y su sombra
    if (sandy(k)) {
      const fringe = hash(X, 5, s + 62) * 2.6;
      let over = 0; for (let n = 1; n <= 4; n++) { const g = kind[o - n * bw]; if (g > B.beach && !sandy(g) && !level[o - n * bw]) { over = n; break; } }
      if (over && over <= fringe) { px[out] = P.soil[kind[o - over * bw]][over + 1 > fringe ? 1 : 2]; continue; }
      if (over && over <= fringe + 1.6) shade = Math.max(shade, 1.5);
      else if (kind[o - 1] > B.beach && !sandy(kind[o - 1])) shade = Math.max(shade, 1);
    }
    let t = 3 + hill + (big - 0.5) * 2 - shade;
    if (k === B.beach) {
      const lake = lakeSide[clamp(Y >> 3, 0, H - 1) * W + clamp(X >> 3, 0, W - 1)];
      // ondas que deja el viento: crestas finas y torcidas, que aparecen y se pierden
      const wave = Math.sin(Y * 1.35 + X * 0.34 + (vnoise(X / 11, Y / 11, s + 63) - 0.5) * 15), calm = vnoise(X / 15, Y / 12, s + 64);
      t += dune > 0.07 ? -0.7 : dune < -0.07 ? 0.7 : 0;
      if (calm > 0.36 && L > 0.72) { if (wave > 0.7) t += 1; else if (wave < -0.66) t -= 1; }
      if (fine > 0.82) t -= 0.7;
      const line = Math.abs(L - 0.7 - (mid - 0.5) * 0.1);                                                     // hasta donde llegó la marea: algas secas y conchillas
      if (!lake && line < 0.02 && fine > 0.5 && big > 0.35) { px[out] = P.wrack[fine > 0.62 ? 1 : 0]; continue; }
      const c = stampAt(X, Y, 9, 7, s + 65, !lake && L < 0.86 ? 0.13 : 0.035, ['shell2', 'stone2', 'shell', 'shell2', 'stone2']);
      if (c) { px[out] = c === 'a' ? P.shell[0] : c === 'b' ? P.shell[1] : P.rock[STONE_T[c]]; continue; }
      const c2 = lake ? null : stampAt(X, Y, 44, 30, s + 66, 0.3, ['wood', 'star', 'wood']);
      if (c2) { px[out] = c2 === 'b' ? P.shell[1] : P.wood[c2 === 'B' ? 1 : 0]; continue; }
      px[out] = R[clamp(Math.round(t), 0, 5)]; continue;
    }
    // orilla de lago: tierra húmeda bajo el filo del pasto
    if (L < 0.57 + (mid - 0.5) * 0.12) { px[out] = P.earth[clamp(Math.round(1.6 + (fine - 0.5) * 2.4 - shade), 0, 3)]; continue; }
    // el filo del pasto, justo donde cae a la arena, agarra luz
    if (k === B.desert) { px[out] = desertAt(X, Y, s, t - (big - 0.5) * 1.2, shade, fine, edge[o]); continue; }
    if (k === B.waste) { const m = edge[o], k2 = other[o]; px[out] = !sandy(k2) && P.blend[k][k2] && m < 0.13 + (mid - 0.5) * 0.2 ? P.blend[k][k2][clamp(Math.round(t), 0, 5)] : wasteAt(X, Y, s, t - (big - 0.5), shade, fine, m); continue; }
    if (sandy(kind[o + bw]) || sandy(kind[o - 1])) t += 0.9; else if (sandy(kind[o + 1])) t -= 1;
    t += (mid - 0.5) * 1.5 + (dune > 0.085 ? -0.6 : dune < -0.085 ? 0.6 : 0);
    let bare = 0, motif = null;
    if (marked[o]) t += vnoise(X / 3, Y / 2.4, s + 109) > 0.5 ? -0.9 : 0.5;      // campo marcado: pasto pisado
    const drop = shed && roadsOf?.map === map && !lakeSide[(Y >> 3) * W + (X >> 3)] ? lerpArr(shed, W, H, (X + 0.5) / GX, (Y + 0.5) / GX) : 0;   // pétalos: sueltos en el borde, amontonados bajo las copas
    if (drop > 0.05) {
      const pal = P.petal, heap = drop * 0.62 + (vnoise(X / 6, Y / 4.5, s + 141) - 0.5) * 0.9 + (fine - 0.5) * 0.16;
      if (heap > 0.52) { px[out] = pal[clamp(Math.round(1.5 + (mid - 0.5) * 1.6 + (fine - 0.5) * 1.8 + hill - shade), 0, 3)]; continue; }
      const c = stampAt(X, Y, 4, 3, s + 142, clamp(heap + 0.22, 0, 0.55), ['leaf2', 'leaf', 'leaf2', 'leaf3']);
      if (c) { px[out] = pal[clamp((c === 'a' ? 2 : 1) - (shade > 1 ? 1 : 0), 0, 3)]; continue; }
    }
    if (k === B.meadow || k === B.cherry) motif = stampAt(X, Y, 6, 5, s + 70, 0.2, ['tuft', 'blade', 'tuft2', 'blade']);
    else if (k === B.savanna) {
      bare = vnoise(X / 8, Y / 5.5, s + 71) + (fine - 0.5) * 0.22 + (big - 0.5) * 0.35 - 0.76;                // peladares de tierra seca
      motif = stampAt(X, Y, 6, 5, s + 72, 0.3, ['tuft', 'tuft2', 'blade']);
    } else if (k === B.forest) {
      const lit = vnoise(X / 9, Y / 7, s + 73) + (fine - 0.5) * 0.3;                                           // hojarasca en manchones y musgo claro
      if (lit > 0.6) {
        const c = stampAt(X, Y, 4, 3, s + 74, 0.62, ['leaf', 'leaf2', 'leaf3', 'leaf2']);
        if (c) { const u = hash(X >> 2, Math.floor(Y / 3), s + 75); px[out] = P.litter[clamp((c === 'a' ? 2 : 1) + (u > 0.72 ? 1 : u < 0.2 ? -1 : 0) - (shade > 1 ? 1 : 0), 0, 3)]; continue; }
        t -= 0.7;
      } else if (lit < 0.26) t += 0.9;
      const c = stampAt(X, Y, 19, 13, s + 76, 0.22, ['twig']);
      if (c) { px[out] = P.litter[0]; continue; }
      motif = stampAt(X, Y, 7, 6, s + 77, 0.2, ['tuft', 'blade', 'tuft2']);
    } else if (k === B.frost) {                                             // debajo del manto: tierra dura, con musgo seco
      motif = stampAt(X, Y, 7, 6, s + 83, 0.2, ['tuft', 'blade', 'tuft2']);
    } else if (k === B.jungle) {                                            // sombra, hojas que se pudren, raíces y algún rayo de sol que llega al piso
      const lit = vnoise(X / 10, Y / 7, s + 84) + (fine - 0.5) * 0.3;
      if (lit > 0.56) {
        const c = stampAt(X, Y, 4, 3, s + 85, 0.7, ['leaf3', 'leaf', 'leaf2', 'leaf3']);
        if (c) { px[out] = P.litter[clamp((c === 'a' ? 1 : 0) + (hash(X >> 2, Math.floor(Y / 3), s + 86) > 0.8 ? 1 : 0), 0, 3)]; continue; }
        t -= 1;
      } else if (vnoise(X / 3.4, Y / 2.6, s + 87) > 0.74) t += 1.5;
      if (stampAt(X, Y, 13, 9, s + 88, 0.3, ['twig'])) { px[out] = P.earth[0]; continue; }
      motif = stampAt(X, Y, 6, 5, s + 89, 0.34, ['tuft2', 'tuft', 'blade']);
    } else {                                                               // colinas: escaloncitos de tierra y lajas que asoman
      const terr = ((lie[o] * 95 + (vnoise(X / 13, Y / 13, s + 78) - 0.5) * 3.4) % 1 + 1) % 1, brk = vnoise(X / 10, Y / 6, s + 79);
      if (brk > 0.52) { if (terr < 0.13) t += 0.8; else if (terr > 0.84) t -= 1; }
      const c = stampAt(X, Y, 13, 9, s + 80, vnoise(X / 30, Y / 30, s + 81) > 0.55 ? 0.34 : 0.08, ['stone2', 'slab', 'stone', 'stone2', 'stone3']);
      if (c) { px[out] = P.rock[STONE_T[c]]; continue; }
      bare = vnoise(X / 6, Y / 4.5, s + 82) + (fine - 0.5) * 0.2 - 0.82;
      motif = stampAt(X, Y, 7, 5, s + 83, 0.24, ['tuft', 'blade', 'tuft2']);
    }
    if (bare > 0) { px[out] = bare < 0.04 ? P.dust[0] : P.dust[clamp(Math.round((k === B.hills ? 1 : 2.1) + (fine - 0.5) * 2 + hill - shade), 1, 3)]; continue; }
    if (motif) t += motif === 'l' ? 1.3 : -1.5;
    t = clamp(Math.round(t), 0, 5);
    const m = edge[o], k2 = other[o];                                      // entre dos pastos: un medio tono desparejo y matas de uno dentro del otro
    px[out] = !sandy(k2) && m < 0.16 + (fine - 0.5) * 0.16 ? P.blend[k][k2][t] : R[t];
  } }
  yield;
  ctx.putImageData(img, tx0 * GX, ty0 * GX);
  for (const w of digs.values()) if (w.p.kind && w.x1 >= tx0 * GX && w.x0 < (tx1 + 1) * GX && w.y1 >= ty0 * GX && w.y0 < (ty1 + 1) * GX) w[white ? 'cutSnow' : 'cut'] = null, w[white ? 'bareSnow' : 'bare'] = undefined;
}
