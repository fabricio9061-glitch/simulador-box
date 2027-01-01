import { nearDen, onRock } from './ground.js';
import { hidesHome as overHome } from './drawn-room.js';
import { treeOnDen } from './on-den.js';
import { hidesHole } from './trunk-hole.js';
import { B, BIOMES } from './biomes.js';
import { hash } from '../core/rng.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { thicket, REGROWTH } from './jungle.js';
import { stand } from './frost.js';
import { clump } from './savanna.js';

// ¿Un árbol acá taparía una construcción, la cerca de un corral o una casa cavada en el suelo?
export const hidesHome = (grid, i) => overHome(grid, i) || treeOnDen(grid, i) || hidesHole(grid, i);

// Árboles del mapa: cuál crece en cada bioma, cuáles se talaron y cuándo vuelven a crecer.
// Devuelve [forma, follaje] o null. r, r2 y r3 son números al azar fijos de la casilla; r3 dice cuáles de esos árboles son frutales
// (qué da cada uno: data/harvest.js). Así un mundo de antes tiene los mismos árboles en los mismos lugares, y algunos dan fruta.
const KIND = Object.fromEntries(['apple', 'cherry', 'orange', 'walnut', 'olive', 'banana', 'palm', 'saguaro', 'date', 'mesquite', 'ceiba', 'mahogany', 'fern', 'baobab'].map(k => [k, [k, k]]));
const WILD_FRUIT = {                                                       // bioma: [hasta qué r3, cuál]
  [B.forest]: [[0.04, 'apple'], [0.07, 'cherry'], [0.11, 'walnut']], [B.meadow]: [[0.14, 'apple'], [0.24, 'cherry'], [0.36, 'orange'], [0.46, 'olive'], [0.52, 'banana']],
  [B.savanna]: [[0.12, 'olive']], [B.hills]: [[0.2, 'olive'], [0.27, 'walnut']], [B.beach]: [[0.35, 'banana']],
  [B.jungle]: [[0.09, 'banana']],
};
export function treeFor(b, r, r2, r3 = 1) {
  const t = woodFor(b, r, r2), f = t && WILD_FRUIT[b]?.find(q => r3 < q[0]);
  return f ? KIND[f[1]] : t;
}
function woodFor(b, r, r2) {
  if (b === B.forest) return r < 0.55 ? (r2 < 0.55 ? ['oak', 'green'] : r2 < 0.85 ? ['birch', 'birch'] : ['oak', 'autumn']) : null;
  if (b === B.cherry) return r < 0.4 ? (r2 < 0.88 ? KIND.cherry : r2 < 0.95 ? ['birch', 'birch'] : ['oak', 'green']) : null;   // cerezos con claros, y algún otro mezclado
  if (b === B.jungle) return r < 0.6 ? (r2 < 0.15 ? KIND.ceiba : r2 < 0.72 ? KIND.mahogany : KIND.fern) : null;   // ceibas que asoman, la bóveda de caobas y helechos gigantes a la sombra
  if (b === B.frost) return r < 0.34 ? (r2 < 0.86 ? ['pine', 'pine'] : ['birch', 'birch']) : null;   // pinos, y algún abedul pelado
  if (b === B.meadow) return r < 0.06 ? (r2 < 0.6 ? ['oak', 'green'] : r2 < 0.8 ? ['birch', 'birch'] : ['bush', 'green']) : null;
  if (b === B.savanna) return r < 0.07 ? (r2 < 0.8 ? ['acacia', 'acacia'] : r2 < 0.9 ? KIND.mesquite : KIND.baobab) : null;   // acacias de copa chata, algún espinillo y, cada tanto, un baobab
  if (b === B.hills) return r < 0.22 ? (r2 < 0.75 ? ['pine', 'pine'] : ['oak', 'autumn']) : null;
  if (b === B.mountain) return r < 0.05 ? ['pine', 'pine'] : null;
  if (b === B.beach) return r < 0.03 ? KIND.palm : null;
  if (b === B.desert) return r < 0.075 ? (r2 < 0.68 ? KIND.saguaro : KIND.mesquite) : null;
  return null;
}
// En la tierra radiactiva los árboles que había se secan de pie, con la hoja color óxido.
const DEAD = Object.fromEntries(['oak', 'birch', 'pine', 'acacia'].map(k => [k, [k, k === 'pine' || k === 'acacia' ? 'withered' : 'dead']]));
// Lo que crece después (waste-life.js): del 5 en adelante, árboles.
export const WILD = { crust: 1, caps: 2, worm: 3, litter: 4, birch: 5, pine: 6 };
const AFTER = { [WILD.birch]: ['birch', 'sickly'], [WILD.pine]: ['pine', 'forked'] };
const dry = t => t && (DEAD[t[0]] ?? DEAD.oak);
export function wildTreeKind(map, i) {
  return map.rad?.[i] ? dry(livingTree(map, i, map.under?.[i] ?? B.meadow)) : livingTree(map, i, map.bio[i]);
}
const livingTree = (map, i, bio) => map.painted?.[i] === B.iceisle ? null : map.oasis?.[i] ? (hash(i % map.W, (i / map.W) | 0, map.seed + 5) < (map.oasis[i] === 2 ? 0.3 : 0.12) ? KIND.date : null) : treeFor(bio, hash(i % map.W, (i / map.W) | 0, map.seed + 5) / (bio === B.jungle ? thicket(map, i) : bio === B.frost ? stand(map, i) : bio === B.savanna ? clump(map, i) : 1), hash(i % map.W, (i / map.W) | 0, map.seed + 6), hash(i % map.W, (i / map.W) | 0, map.seed + 9));

// Árboles que plantan los aldeanos (fuera del pueblo): forma y follaje fijos por tipo. Del 5 al 13, los frutales del monte; después, los de la selva.
export const PLANTED = [null, ['oak', 'green'], ['birch', 'birch'], ['pine', 'pine'], ['oak', 'autumn'], KIND.apple, KIND.cherry, KIND.orange, KIND.walnut, KIND.olive, KIND.banana, KIND.palm, KIND.saguaro, KIND.date, KIND.mahogany, KIND.ceiba, ['acacia', 'acacia'], KIND.baobab, KIND.mesquite, KIND.fern];
// Los que nacieron solos de la semilla de otro (reseed) llevan el mismo número más SOWN: son silvestres, no de nadie.
export const SOWN = 32;
const codeOf = k => (k ? Math.max(0, PLANTED.findIndex(q => q && q[0] === k[0] && q[1] === k[1])) : 0);
export const byHand = (grid, i) => grid.planted?.[i] > 0 && grid.planted[i] < SOWN;
export const inOrchard = (grid, i) => grid.planted?.[i] >= 5 && grid.planted[i] <= 13;              // frutal plantado a propósito: no se tala para limpiar
// Sobre la roca pelada no hay tierra para las raíces: cuenta la roca que se ve, también la de los peñascos de cuevas y volcanes.
const bareRock = (grid, i) => !!grid.caves && onRock(grid, i % grid.w, (i / grid.w) | 0);
// Una piedra suelta o una veta es más ancha que su casilla: el tronco de al lado o de justo atrás queda parado encima.
const onStone = (grid, i) => !!grid.ore && [1, -1, grid.w].some(d => grid.ore[i + d]);
// Al lado del agua o justo arriba: la orilla se dibuja curva y se mete en la casilla, y el tronco quedaría parado en el agua.
const WET = BIOMES.map(b => !!b.water);
export const onShore = (grid, i) => { const b = grid.map.bio, W = grid.w; return !!(WET[b[i + W]] || WET[b[i + 1]] || WET[b[i - 1]] || (WET[b[i + W - 1]] && WET[b[i + W + 1]])); };
// Qué árbol crece en la casilla: el plantado, o el silvestre si no arrancaron el tocón.
export const treeAt = (grid, i) => bareRock(grid, i) ? null : grid.planted?.[i] ? (grid.map.rad?.[i] ? AFTER[grid.map.wild?.[i]] ?? dry(PLANTED[grid.planted[i] % SOWN]) : PLANTED[grid.planted[i] % SOWN]) : grid.cleared?.[i] ? null : wildTreeKind(grid.map, i);
export const treeKind = (map, i) => wildTreeKind(map, i);

// Un tocón no vuelve a ser árbol (lo pidió el dueño, 31 dic): se pudre y deja el lugar libre, y ahí o al lado nace uno nuevo si cae una semilla
// de un árbol en pie (reseed). Talado todo alrededor, el monte vuelve de a poco y desde los bordes. En la vida real el pino no rebrota del tocón, y al roble o al abedul viejos
// les cuesta cada vez más (extension.psu.edu/what-makes-some-tree-species-prolific-stump-sprouters). Solo rebrotan el bananero, que es una hierba de raíz viva,
// y los tocones que cuidan los elfos (resprout, elf-folk.js).
// treeCutUntil: con más de ROT_TICKS por delante es un tocón; con SAPLING_TICKS o menos, uno nuevo que crece.
export const REGROW_DAYS = 10;
const CACTUS_DAYS = 48;                              // el cactus gigante crece lentísimo: talado, tarda dos años del juego
export const isCactus = (grid, i) => treeAt(grid, i)?.[0] === 'saguaro';
const HALF_DAY = TICKS_PER_DAY / 2, DRY = (CACTUS_DAYS - 6) * TICKS_PER_DAY;   // DRY: el cactus roto ya se secó (driedOut, cactus-fire.js)
export const SAPLING_TICKS = 4 * TICKS_PER_DAY;   // de recién nacido a árbol grande
export const growStage = left => (left > 3 * TICKS_PER_DAY ? 0 : left > 2 * TICKS_PER_DAY ? 1 : 2);   // brote, arbolito, y árbol joven a dos tercios de la altura
export const ROT_TICKS = (REGROW_DAYS - 3) * TICKS_PER_DAY;   // a los 3 días el tocón se pudre

// Marca los árboles según el bioma; los talados siguen talados hasta que les toque crecer. Con grow en false no agrega ninguno:
// solo saca lo que quedó sobre la roca, en la orilla o pegado a una piedra (árboles, tocones y matas de bayas) cuando aparecen las cuevas o un volcán, o al cargar.
export function plantTrees(grid, grow = true) {
  const n = grid.w * grid.h;
  grid.tree ??= new Uint8Array(n);
  grid.treeCutUntil ??= new Float32Array(n);
  grid.cleared ??= new Uint8Array(n); grid.planted ??= new Uint8Array(n);
  grid.treeVersion = (grid.treeVersion ?? 0) + 1;
  if (grid.caves) for (let i = 0; i < n; i++) if ((grid.tree[i] || grid.treeCutUntil[i] || grid.bush?.[i]) && bareRock(grid, i)) {
    grid.tree[i] = 0; grid.treeCutUntil[i] = 0; if (grid.snag) grid.snag[i] = 0;
    if (grid.bush?.[i]) { grid.bush[i] = 0; grid.berries[i] = 0; const k = grid.bushList.indexOf(i); if (k >= 0) grid.bushList.splice(k, 1); }
  }
  if (grid.caves && !grow) for (let i = 0; i < n; i++) if (grid.tree[i] && onStone(grid, i)) { grid.tree[i] = 0; grid.cleared[i] = 1; grid.planted[i] = 0; }
  if (grow) for (let i = 0; i < n; i++) grid.tree[i] = !grid.treeCutUntil[i] && treeAt(grid, i) && !grid.built?.[i] && !grid.farm?.[i] && !grid.herb?.[i] && !hidesHome(grid, i) ? 1 : 0;
  for (let i = 0; i < n; i++) if (grid.tree[i] && onShore(grid, i)) { grid.tree[i] = 0; grid.cleared[i] = 1; grid.planted[i] = 0; }
}

export function cutTree(grid, i, tick, days = REGROW_DAYS) {
  if (!grid.tree[i]) return false;
  if (isCactus(grid, i)) days = Math.max(days, CACTUS_DAYS);
  else if (grid.map.bio[i] === B.jungle && days === REGROW_DAYS) days = REGROWTH;   // la selva se cierra enseguida
  grid.tree[i] = 0; grid.treeCutUntil[i] = tick + days * TICKS_PER_DAY; grid.treeVersion++;
  if (grid.snag) grid.snag[i] = 0;                                     // si el fuego lo voltea, fire.js lo marca como quemado
  return true;
}

// Cada medio día: los árboles talados vuelven a crecer si la casilla sigue libre.
export function treeSystem(grid, tick) {
  if (tick % HALF_DAY) return;
  reseed(grid, tick);
  for (let i = 0; i < grid.tree.length; i++) {
    const t = grid.treeCutUntil[i];
    if (!t) continue;
    if (t > tick) { const r = t - tick;
      if (r > SAPLING_TICKS && r <= (grid.snag?.[i] || isCactus(grid, i) ? SAPLING_TICKS + HALF_DAY : ROT_TICKS)) { leaveGap(grid, i, tick); continue; }   // se terminó de pudrir: queda la tierra
      if ((r <= SAPLING_TICKS / 2 && r > SAPLING_TICKS / 2 - HALF_DAY) || (r <= 3 * TICKS_PER_DAY && r > 3 * TICKS_PER_DAY - HALF_DAY) || (r <= DRY && r > DRY - HALF_DAY)) grid.treeVersion++; continue; }   // asoma el brote / crece / se seca el cactus roto
    if (grid.pen?.[i] >= 0) { grid.treeCutUntil[i] = 0; grid.cleared[i] = 1; grid.planted[i] = 0; continue; }   // dentro de un corral no vuelve a crecer
    if (grid.farm[i] || grid.built[i] || grid.plan[i] || hidesHome(grid, i)) continue;
    if ((grid.map.rad?.[i] && !(grid.map.wild?.[i] >= WILD.birch)) || grid.craterAt?.[i]) { grid.treeCutUntil[i] = tick + SAPLING_TICKS + HALF_DAY; continue; }   // en tierra envenenada o en un cráter no brota nada: espera
    grid.treeCutUntil[i] = 0; if (grid.snag) grid.snag[i] = 0;
    if (treeAt(grid, i) && !onShore(grid, i)) { grid.tree[i] = 1; grid.treeVersion++; }
  }
}

// ---- Lo que se llevó la crecida ---- (brook.js) grid.swept: [casilla, qué árbol había (0: el silvestre), desde cuándo está en seco].
// El agua deja barro pelado y húmedo, que es donde mejor germinan los árboles de la orilla (USGS, «managed flood to restore riparian forests»): si hay un
// árbol en pie cerca que tire semillas, brota uno del mismo tipo; si no hay ninguno, depende de las que haya traído el agua, y tarda mucho más.
// Donde el agua pasa seguido, cada crecida se lleva el brote y vuelve a empezar: queda más despejado, como un cauce de verdad.
// ---- Lo que dejó un tocón ---- La misma lista, con un 1 al final. SPREAD: hasta dónde llegan las semillas de cada uno y qué tan seguido prende una (por medio día).
// Las del abedul, el pino, la ceiba y la caoba vuelan; las bellotas y las nueces caen cerca o las lleva un animal; las de fruta, los pájaros.
const SPREAD = { birch: [12, 0.3], pine: [10, 0.25], oak: [7, 0.22], walnut: [6, 0.18], bush: [6, 0.25], acacia: [6, 0.2], mesquite: [7, 0.15], baobab: [6, 0.08], saguaro: [8, 0.03], ceiba: [12, 0.35], mahogany: [10, 0.35], fern: [12, 0.4], palm: [6, 0.15], date: [6, 0.15], banana: [3, 0.25] }, FRUIT = [8, 0.2];
const LOST = 0.001;                                  // sin ninguno cerca, casi nunca: una que trajo un pájaro de lejos
export function leaveGap(grid, i, tick) {
  const kind = codeOf(treeAt(grid, i)); grid.treeCutUntil[i] = 0; grid.cleared[i] = 1; grid.planted[i] = 0; if (grid.snag) grid.snag[i] = 0; grid.treeVersion++;
  if (grid.pen?.[i] >= 0) return;
  const S = grid.swept ??= [], q = S.find(o => o[0] === i); if (q) { q[2] = tick; return; }
  S.push([i, kind, tick, 1]);
}
// ¿Prendió una semilla? Nace al lado de donde estaba el tocón, del mismo tipo que el árbol que la soltó.
function sprout(grid, o, tick, gaps) {
  const [i, was] = o, W = grid.w, x = i % W, y = (i / W) | 0, bio = grid.map.bio, turn = Math.floor(tick / HALF_DAY);
  if (grid.tree[i] || grid.treeCutUntil[i]) return true;                   // ya plantaron otro
  if (grid.built[i] || grid.farm[i] || grid.pen?.[i] >= 0) return false;
  const luck = hash(i, turn, 948); if (luck > 0.4) return false;
  const near = []; for (let b = -12; b <= 12; b++) for (let a = -12; a <= 12; a++) {
    if (!grid.inside(x + a, y + b)) continue; const j = i + a + b * W; if (!grid.tree[j]) continue;
    const k = treeAt(grid, j); if (!k || (bio[j] !== bio[i] && codeOf(k) !== was)) continue; const [far, p] = SPREAD[k[0]] ?? FRUIT; if (Math.hypot(a, b) <= far) near.push([codeOf(k), p]);
  }
  const [code, p] = near.length ? near[Math.floor(hash(i, turn, 949) * near.length)] : [was, LOST]; if (luck > p) return false;
  const from = Math.floor(hash(i, turn, 950) * 24), spots = [];
  if (code) for (let k = 0; k < 25; k++) { const c = (k + from) % 25, a = c % 5 - 2, b = ((c / 5) | 0) - 2; if ((a || b) && grid.inside(x + a, y + b)) spots.push(i + a + b * W); }
  const at = [...spots.filter(j => bio[j] === bio[i] && (!grid.cleared[j] || gaps.has(j)) && !grid.street?.[j] && !grid.bush?.[j]).slice(0, 8), i].find(j => seedling(grid, j)); if (at == null) return false;   // lo que alguien despejó a propósito queda despejado
  grid.planted[at] = code ? code + SOWN : 0; grid.cleared[at] = 0;
  if (!treeAt(grid, at)) { grid.cleared[at] = 1; grid.planted[at] = 0; return true; }
  if (grid.flower?.[at]) { grid.flower[at] = 0; grid.flowerCount = Math.max(0, (grid.flowerCount ?? 1) - 1); }
  grid.treeCutUntil[at] = tick + SAPLING_TICKS; grid.treeVersion++; const E = grid.eth ??= {}; E.naceDeSemilla = (E.naceDeSemilla ?? 0) + 1; return true;
}
// Una semilla enterrada que nadie fue a buscar (squirrels.js): si el lugar sirve, brota ahí. Lo que alguien despejó a propósito queda despejado.
export function growFrom(grid, i, code, tick) {
  if (!code || (grid.cleared[i] && !grid.planted[i]) || grid.street?.[i] || grid.bush?.[i] || !seedling(grid, i) || grid.map.bio[i] === B.desert || grid.map.bio[i] === B.beach) return false;
  const was = [grid.planted[i], grid.cleared[i]]; grid.planted[i] = code + SOWN; grid.cleared[i] = 0; if (!treeAt(grid, i)) { [grid.planted[i], grid.cleared[i]] = was; return false; }
  if (grid.flower?.[i]) { grid.flower[i] = 0; grid.flowerCount = Math.max(0, (grid.flowerCount ?? 1) - 1); }
  grid.treeCutUntil[i] = tick + SAPLING_TICKS; grid.treeVersion++; const E = grid.eth ??= {}; E.naceDeSemilla = (E.naceDeSemilla ?? 0) + 1; return true;
}
const MUD = 1.5 * TICKS_PER_DAY, SEEDS = 7;
export function sweep(grid, i, tick) {
  const S = grid.swept ??= [], q = S.find(o => o[0] === i); if (q) { q[2] = tick; return; }
  S.push([i, grid.planted[i] ?? 0, tick]);
}
const seedling = (grid, i) => { const W = grid.w, x = i % W, y = (i / W) | 0; return plantable(grid, x, y) && !grid.tree[i] && !grid.treeCutUntil[i] && !grid.built?.[i] && !grid.farm?.[i] && !grid.plan?.[i] && !grid.road?.[i] && !grid.blocked?.[i] && !grid.ore?.[i] && !grid.herb?.[i] && !grid.herb?.[i - W] && !(grid.pen?.[i] >= 0) && !hidesHome(grid, i); };
function reseed(grid, tick) {
  const S = grid.swept; if (!S?.length) return; const W = grid.w;
  let gaps = null;
  grid.swept = S.filter(o => {
    if (o[3]) return !sprout(grid, o, tick, gaps ??= new Set(S.filter(q => q[3]).map(q => q[0])));
    const [i, kind, dry] = o; if (grid.brook?.[i]) { o[2] = tick; return true; }
    if (grid.tree[i] || grid.treeCutUntil[i] || grid.built?.[i] || grid.road?.[i]) return false;   // ya hay otra cosa: no espera más
    if (tick - dry < MUD) return true;
    let near = 0; const x = i % W, y = (i / W) | 0; for (let b = -SEEDS; b <= SEEDS && !near; b++) for (let a = -SEEDS; a <= SEEDS; a++) if (grid.inside(x + a, y + b) && grid.tree[i + a + b * W]) { near = 1; break; }
    if (hash(i, Math.floor(tick / HALF_DAY), 947) > (near ? 0.25 : 0.03) || !seedling(grid, i)) return true;
    grid.planted[i] = kind; grid.cleared[i] = 0; if (!treeAt(grid, i)) { grid.cleared[i] = 1; grid.planted[i] = 0; return false; }
    if (grid.flower?.[i]) { grid.flower[i] = 0; grid.flowerCount = Math.max(0, (grid.flowerCount ?? 1) - 1); }
    grid.treeCutUntil[i] = tick + SAPLING_TICKS; grid.treeVersion++; (grid.eth ??= {}).brotaTrasCrecida = (grid.eth.brotaTrasCrecida ?? 0) + 1; return false;
  });
}

// ---- Tocones en el pueblo y árboles nuevos afuera ----
// Radio del pueblo: hasta la casa más lejana del centro, más un margen.
export function coreRadius(w, v) {
  const [cx, cy] = v.center; let r = 6;
  for (const h of v.huts ?? []) { const p = w.get(h, 'Position'); if (p) r = Math.max(r, Math.hypot(p.x - cx, p.y - cy)); }
  return Math.min(30, r + 5);
}
// Tocones (árbol talado que todavía no volvió) dentro del pueblo: los aldeanos los arrancan.
export function stumpsIn(grid, v, tick) {
  const [cx, cy] = v.center, R = v.coreR ?? 10, W = grid.w, out = [];
  for (let y = Math.max(0, Math.floor(cy - R)); y <= Math.min(grid.h - 1, Math.ceil(cy + R)); y++)
    for (let x = Math.max(0, Math.floor(cx - R)); x <= Math.min(W - 1, Math.ceil(cx + R)); x++) {
      const i = y * W + x;
      if (grid.treeCutUntil[i] - tick > ROT_TICKS && !grid.tree[i] && Math.hypot(x - cx, y - cy) <= R && !grid.built[i] && treeAt(grid, i)) out.push(i);
    }
  return out;
}
// ¿Hay una mata de bayas que se pisaría con lo que se plante acá? (plant-room.js)
const bushNear = (grid, i) => [0, -1, 1, -grid.w].some(d => grid.bush?.[i + d]);
// Tierra donde agarra una planta: ni roca, ni pegada a una piedra o a una mata, ni tapando una cueva.
export const plantable = (grid, x, y) => grid.inside(x, y) && !grid.map.rad?.[y * grid.w + x] && !grid.craterAt?.[y * grid.w + x] && !grid.brook?.[y * grid.w + x] && grid.terrainPassable(x, y) && !nearDen(grid, x, y, 3) && !onRock(grid, x, y) && !onStone(grid, y * grid.w + x) && !onShore(grid, y * grid.w + x) && !bushNear(grid, y * grid.w + x);
const PLANT_FOR = { [B.forest]: [1, 2], [B.meadow]: [1, 4], [B.savanna]: [16, 16, 16, 17], [B.hills]: [3], [B.cherry]: [1, 2], [B.jungle]: [14, 14, 15], [B.frost]: [3] };
// Lugar para plantar un árbol: fuera del pueblo, en el anillo de afuera, en tierra libre.
export function plantSpot(grid, v, rng) {
  const [cx, cy] = v.center, R = v.coreR ?? 10, W = grid.w;
  for (let k = 0; k < 60; k++) {
    const a = rng() * Math.PI * 2, r = R + 3 + rng() * 10, x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r);
    if (!grid.inside(x, y) || !grid.terrainPassable(x, y) || nearDen(grid, x, y, 4)) continue;   // que la copa no tape una cueva
    const i = y * W + x;
    if (!PLANT_FOR[grid.map.bio[i]] || grid.tree[i] || grid.treeCutUntil[i] || grid.farm[i] || grid.built[i] || grid.plan[i] || grid.road?.[i] || grid.blocked[i] || hidesHome(grid, i) || grid.herb?.[i] || grid.herb?.[i - W] || bushNear(grid, i) || grid.ore?.[i] || grid.pen?.[i] >= 0 || onRock(grid, x, y) || onStone(grid, i) || onShore(grid, i)) continue;
    return i;
  }
  return -1;
}
export function plantTree(grid, i, tick, rng) {
  const opts = PLANT_FOR[grid.map.bio[i]] ?? [1];
  grid.planted[i] = opts[Math.floor(rng() * opts.length)]; grid.cleared[i] = 0;
  grid.treeCutUntil[i] = tick + SAPLING_TICKS; grid.treeVersion++;           // brota enseguida y en cuatro días es un árbol
}
export function uprootStump(grid, i) {
  grid.treeCutUntil[i] = 0; grid.cleared[i] = 1; grid.planted[i] = 0; grid.treeVersion++;
  if (grid.snag) grid.snag[i] = 0;
}
