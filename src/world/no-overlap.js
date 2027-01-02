// La regla «nada encimado»: dos cosas del mapa no ocupan el mismo lugar, contando el dibujo entero y no solo el pie. Acá se acomoda lo
// que ya quedó mal: al crear el mundo, al abrir una partida, al cambiar el terreno y apenas aparece una construcción nueva.
// Lo que nace o se planta después ya pregunta antes (herbClash, bushClash, flowerClash, antSoil y covered, en drawn-room.js).
import { drawings, treeBehind, eachTile, inFront, refreshCovered, covered, drawnAt, nestCovered } from './drawn-room.js';
import { BUILD, KINDS, bigKind, demolish } from './build.js';
import { inRow, plannedBox } from './build-room.js?v=932';
import { TICKS_PER_DAY } from '../core/time.js';
import { hash } from '../core/rng.js';
import { onCave, onRock } from './ground.js';
import { waterIn } from './dry-land.js';
import { plantable } from './trees.js';
import { bushClash, spaceBushes } from './plant-room.js';
import { flowerClash, isTall, spaceFlowers } from './flower-room.js';
import { canFlower } from './insects.js';
import { antSpotNear } from './spacing.js';
import { ORE } from './ores.js';
import { holeHidden } from './trunk-hole.js';
import { clearLeans } from './lean-to.js?v=932';
import { dungClashes } from './dung-room.js';
import { densSign, onDen, onDig, oreOnDen, treeOnDen, bushOnDen } from './on-den.js';

// ---- matas que sirven (algodón, manzanilla, menta, aloe, cactus) ----
const LOW = new Set([2, 3, 7]);                                                 // manzanilla, menta y hongos: bajos, pueden ir pegadas entre sí
export function herbClash(grid, i, h) {
  const W = grid.w, { herb, bush, flower } = grid;
  if (covered(grid, i) || onDen(grid, i)) return true;
  if (grid.tree[i + W] || grid.treeCutUntil[i + W]) return true;             // la copa del árbol de adelante la taparía entera
  for (const d of [-1, 1, W, -W]) {
    if (bush[i + d] || (d !== -W && isTall(flower?.[i + d]))) return true;
    if (herb[i + d] && !(LOW.has(h) && LOW.has(herb[i + d]))) return true;
  }
  return false;
}
export const herbFree = (grid, i, singed = false) => !grid.rocky?.[i] && !grid.brook?.[i] && grid.terrainPassable(i % grid.w, (i / grid.w) | 0) && !grid.tree[i] && !grid.treeCutUntil[i] && !grid.bush[i] && !grid.farm[i] && !grid.built[i] && !grid.plan[i] && !grid.road?.[i] && !grid.blocked[i]
  && !(grid.lava?.[i] > 0.02) && !grid.basalt?.[i] && !grid.ore?.[i] && !grid.cone?.[i] && (singed || (!grid.fire?.[i] && !(grid.burnt?.[i] > 30)));   // singed: sin mirar si se quemó
export const canHerb = (grid, i, h) => plantable(grid, i % grid.w, (i / grid.w) | 0) && herbFree(grid, i) && !herbClash(grid, i, h);

// La casilla más cercana a i donde ok(j), o -1. Un poco al azar, que no queden en fila.
function nearest(grid, i, reach, ok) {
  const W = grid.w, x0 = i % W, y0 = (i / W) | 0; let best = -1, bd = 1e9;
  for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) {
    const x = x0 + dx, y = y0 + dy, d = Math.hypot(dx, dy) + hash(x, y, 93);
    if (d < bd && x > 0 && y > 0 && x < W - 1 && y < grid.h - 1 && ok(y * W + x)) { bd = d; best = y * W + x; }
  }
  return best;
}
// Corre cada mata encimada al claro más cercano de su mismo terreno, con lo que tenía para cosechar. Sin lugar, se va.
export function spaceHerbs(grid, reach = 10) {
  if (!grid.herb) return 0;
  const { herb, fruit } = grid, bio = grid.map.bio; let n = 0;
  for (let i = 0; i < herb.length; i++) {
    const h = herb[i]; if (!h || !herbClash(grid, i, h)) continue;
    const has = fruit?.[i] ?? 0; herb[i] = 0; if (fruit) fruit[i] = 0; n++;
    const j = nearest(grid, i, reach, k => k !== i && bio[k] === bio[i] && !herb[k] && canHerb(grid, k, h)); if (j < 0) continue;
    herb[j] = h;
    if (fruit) { fruit[j] = has; if (grid.plantK) { grid.plantK[j] = grid.plantK[i]; grid.plantK[i] = 0; } }
    if (grid.flower?.[j]) { grid.flower[j] = 0; grid.nectar[j] = 0; grid.flowerCount = Math.max(0, (grid.flowerCount ?? 1) - 1); }
  }
  if (n) grid.plantV = -1;                                                   // rehacer la lista de plantas (harvest.js)
  return n;
}

// ---- lo que quedó debajo de una construcción ----
// Los árboles se talan, también los de justo adelante, que le echan la copa encima (la madera va al montón del pueblo). La fila de más
// atrás no cuenta: ahí el árbol asoma por detrás del techo.
function fellUnder(grid, w, d) {
  let n = 0;
  if (d.st.kind === 'stash' && !d.st.capsule && !d.st.gate && !d.st.totem && !d.st.heart && !d.st.hearth) return;                                         // recién llegados, un montoncito en el suelo: todavía no talan
  const fell = (i, row) => {
    if ((!row && treeBehind(d)) || !(grid.tree[i] || grid.treeCutUntil[i])) return;
    if (grid.tree[i] && !d.st.alien && d.st.folk !== 'elf') { const inv = w.get(d.e, 'Inventory'); if (d.st.shop) d.st.felled = (d.st.felled ?? 0) + 2; else if (inv) inv.items.wood = (inv.items.wood ?? 0) + 2; }   // en una tienda (shops.js) lo del mostrador es del dueño: esa madera va al almacén
    grid.tree[i] = 0; grid.treeCutUntil[i] = 0; grid.cleared[i] = 1; grid.planted[i] = 0; if (grid.snag) grid.snag[i] = 0; n++;
  };
  eachTile(grid, d, fell); eachTile(grid, inFront(d), i => fell(i, 1));
  if (n) grid.treeVersion++;
}
// ¿El dibujo de una piedra parada en la casilla k cae sobre el agua? Es más ancho y más alto que su casilla (cropOf, en render/diggings.js).
const overWater = (grid, k) => waterIn(grid, k % grid.w, (k / grid.w) | 0, [-1, 1, -1, 1]);
// Las casillas donde una piedra quedaría en medio del agua que junta dos lagos: el mismo margen que esa agua deja al rodearlas (AROUND, en fish-cross.js).
const inRills = grid => new Set((grid.rills ?? []).flatMap(r => r.path.slice(1, -1).flatMap(i => [0, -1, 1, grid.w, grid.w - 1, grid.w + 1, -grid.w].map(d => i + d))));
// Una roca es más ancha y más alta que su casilla: tampoco puede estar pegada al costado de un edificio ni justo adelante, que lo tapa.
const oreHides = (grid, i) => grid.ore[i] !== ORE.COAL && grid.ore[i] !== ORE.OBSIDIAN && nearWall(grid, i);
const nearWall = (grid, i) => [-1, 1, -grid.w - 1, -grid.w, -grid.w + 1].some(d => covered(grid, i + d));
// ¿Entra una piedra entera acá sin pisar ni tapar nada? Lo que ocupa la casilla misma lo mira quien pregunta (herbFree, o oreRoom en nature-tools.js).
export const oreClear = (grid, k, rills = inRills(grid)) => !covered(grid, k) && !nearWall(grid, k) && !oreOnDen(grid, k) && !onCave(grid, k % grid.w, (k / grid.w) | 0, 1) && !overWater(grid, k) && !rills.has(k) && ![-1, 1, grid.w, -grid.w].some(d => grid.ore[k + d] || grid.tree[k + d] || grid.bush[k + d] || grid.farm[k + d]);
function moveOres(grid) {
  const rills = inRills(grid); let n = 0;
  for (const i of [...(grid.oreList ?? [])]) {
    const kind = grid.ore[i], hid = kind && (covered(grid, i) || oreHides(grid, i) || oreOnDen(grid, i));
    if (!kind || (!hid && (kind === ORE.OBSIDIAN || kind === ORE.COAL || !(overWater(grid, i) || rills.has(i))))) continue;   // la obsidiana queda donde se enfrió la lava, y el carbón, al alcance de su mina
    const left = grid.oreLeft[i], bio = grid.map.bio, rocky = !hid && onRock(grid, i % grid.w, (i / grid.w) | 0);   // una veta de la sierra se queda en la sierra
    const room = same => nearest(grid, i, 12, k => { const x = k % grid.w, y = (k / grid.w) | 0; return (!same || bio[k] === bio[i]) && herbFree(grid, k) && !grid.herb?.[k] && onRock(grid, x, y) === rocky && oreClear(grid, k, rills); });
    let j = room(true); if (j < 0 && (hid || rills.has(i))) j = room(false);           // en un bosque cerrado, al claro más cercano aunque sea de otro bioma
    if (j < 0) continue;
    grid.ore[i] = 0; grid.oreLeft[i] = 0; grid.ore[j] = kind; grid.oreLeft[j] = left; grid.oreList[grid.oreList.indexOf(i)] = j; n++;
    if (grid.flower?.[j]) { grid.flower[j] = 0; grid.nectar[j] = 0; grid.flowerCount = Math.max(0, (grid.flowerCount ?? 1) - 1); }   // la piedra cayó sobre una flor
  }
  if (n) grid.oreVersion = (grid.oreVersion ?? 0) + 1;
}
// Los árboles que le tapan la boca a una madriguera o a una osera, o que crecieron arriba: las raíces quedaron en el aire y el árbol ya no está.
function fellOnDens(grid) {
  let n = 0;
  for (let i = 0; i < grid.tree.length; i++) if ((grid.tree[i] || grid.treeCutUntil[i]) && treeOnDen(grid, i)) { grid.tree[i] = 0; grid.treeCutUntil[i] = 0; grid.cleared[i] = 1; grid.planted[i] = 0; if (grid.snag) grid.snag[i] = 0; n++; }
  if (!n) return; grid.treeVersion++;
  for (const o of grid.bearDens ?? []) if (o.root && !grid.tree[(o.y - 2) * grid.w + o.x]) o.root = false;   // el que tenía encima, de cuando se cavaba al pie del tronco: ya no la sostiene nadie
}
function moveAnthills(grid) {
  for (const a of grid.anthills ?? []) {
    if (a.dead || !covered(grid, Math.floor(a.y) * grid.w + Math.floor(a.x))) continue;
    const at = antSpotNear(grid, a.x, a.y, 10, 3, a); if (at) [a.x, a.y] = at;
  }
}

// Los nidos en el suelo (la pata y la cocodrila), con sus huevos: el que los cuida va con ellos.
const nestOf = c => (c.gone ? null : c.k === 'duck' && c.eggs > 0 && c.nx != null ? { x: c.nx, y: c.ny, put: (x, y) => { c.nx = x; c.ny = y; } } : c.k === 'caiman' && c.nest?.eggs > 0 ? { x: c.nest.x, y: c.nest.y, put: (x, y) => { c.nest.x = x; c.nest.y = y; } } : null);
// Los huevos enterrados (tortugas, camaleones, lagartijas) no los cuida nadie, pero también se corren si les construyen arriba.
const buried = grid => { const s = grid.critterState; return [s?.tortNests, s?.turtleNests, s?.chamNests, s?.lizNests].flatMap(l => l ?? []); };
const freeForNest = (grid, k) => { const x = k % grid.w, y = (k / grid.w) | 0; return herbFree(grid, k) && !grid.herb?.[k] && !nestCovered(grid, x + 0.5, y + 0.5) && !onDen(grid, k) && !onCave(grid, x, y, 1) && !onRock(grid, x, y) && !waterIn(grid, x, y, [-1, 1, -1, 1]) && ![-1, 1, grid.w].some(d => grid.tree[k + d] || grid.bush[k + d] || grid.ore?.[k + d]); };
function moveNests(grid) {
  for (const n of buried(grid)) {
    if (!nestCovered(grid, n.x, n.y)) continue; const i = Math.floor(n.y) * grid.w + Math.floor(n.x), bio = grid.map.bio;
    let j = nearest(grid, i, 12, k => bio[k] === bio[i] && freeForNest(grid, k)); if (j < 0 && !grid.critterState?.turtleNests?.includes(n)) j = nearest(grid, i, 12, k => freeForNest(grid, k)); if (j < 0) continue;   // la de mar, siempre en la arena; las demás, si no hay lugar en el mismo suelo, en el que haya
    n.x = j % grid.w + 0.5; n.y = ((j / grid.w) | 0) + 0.55;
  }
  for (const c of grid.critters ?? []) {
    const n = nestOf(c); if (!n || !nestCovered(grid, n.x, n.y)) continue;
    const j = nearest(grid, Math.floor(n.y) * grid.w + Math.floor(n.x), 10, k => freeForNest(grid, k));
    if (j < 0) continue;
    const x = j % grid.w + 0.5, y = ((j / grid.w) | 0) + 0.5, dx = x - n.x, dy = y - n.y;
    if (Math.hypot(c.x - n.x, c.y - n.y) < 0.8) { c.x += dx; c.y += dy; }     // estaba echado encima
    if (c.tx != null && Math.hypot(c.tx - n.x, c.ty - n.y) < 0.8) { c.tx += dx; c.ty += dy; }
    n.put(x, y); grid.homesAt = null;
  }
}

// Una obra marcada que quedó donde ya hay otra cosa (partidas de antes de la v656): se desmarca, y la madera o la piedra que le habían llevado vuelve al depósito de su pueblo.
function dropPlans(grid, w, list) {
  const D = list.filter(d => d.st.kind !== 'ruin'), hit = (x, y, b, d) => x + b[0] <= d.x + d.box[1] && d.x + d.box[0] <= x + b[1] && y + b[2] <= d.y + d.box[3] && d.y + d.box[2] <= y + b[3];
  for (const i of [...grid.planList]) {
    const k = grid.plan[i], x = i % grid.w, y = (i / grid.w) | 0; if (!bigKind(k) || k === BUILD.DOCK) continue; const b = plannedBox(k); if (!D.some(d => hit(x, y, b, d) && !(k === BUILD.HUT && inRow(d, x, y)))) continue;
    const n = grid.planHave[i], id = grid.planOwner[i]; demolish(grid, x, y); grid.planHave[i] = 0;
    if (n) for (const e of w.query('Structure', 'Inventory')) { const s = w.get(e, 'Structure'); if (!['camp', 'storage', 'stash'].includes(s.kind) || (s.village ?? 0) !== id) continue; const I = w.get(e, 'Inventory').items, it = KINDS[k].item; I[it] = (I[it] ?? 0) + n; break; }
  }
}

// Todo junto. Con now en false corre apenas aparece o se va una construcción (en el mismo paso, si cambió buildVersion), y cuatro veces por día por lo que
// creció. Las matas y las flores se revisan más seguido: una madriguera, un tocón, una cerca o un campo nuevos las dejan mal sin que haya un edificio.
export function noOverlap(grid, w, tick = 0, now = true) {
  if (!now && tick % 5 && grid.buildVersion === grid.apartVersion) return;    // una obra recién empezada limpia su lugar en ese mismo paso
  grid.apartVersion = grid.buildVersion;
  if (grid.brook && grid.brookKey !== grid.brookSeen) { grid.brookSeen = grid.brookKey; moveOres(grid); }   // las piedras que habían quedado en el paso, en partidas de antes
  const dens = densSign(grid); if (dens !== grid.densSeen) { grid.densSeen = dens; fellOnDens(grid); moveOres(grid); spaceBushes(grid); }   // se cavó una casa nueva, o la partida es de antes
  clearLeans(grid, w);                                                     // un refugio de ramas no le quita el lugar a una obra (lean-to.js)
  const list = drawings(grid, w); let sum = 7;
  for (const d of list) sum = (Math.imul(sum, 31) + d.x * 1021 + d.y * 7 + d.box[0] * 3 + d.box[2]) | 0;
  if (!now && sum === grid.apartSum && tick % (TICKS_PER_DAY / 4)) { if (tick % 10 === 0) { spaceHerbs(grid); spaceFlowers(grid, canFlower); moveNests(grid); } return; }
  const fresh = now || sum !== grid.apartSum;
  grid.apartSum = sum; refreshCovered(grid, list);
  if (fresh) { dropPlans(grid, w, list); for (const d of list) fellUnder(grid, w, d); moveOres(grid); spaceBushes(grid); moveAnthills(grid); }
  moveNests(grid);
  spaceHerbs(grid); spaceFlowers(grid, canFlower);
}

// Cuenta lo que está encimado, por pareja. Tiene que dar vacío: lo mira herramientas/revisar.mjs.
export function overlaps(grid, w) {
  const out = {}, add = (k, i) => (out[k] ??= []).push([i % grid.w, (i / grid.w) | 0]), list = drawings(grid, w), over = new Map();
  for (const d of list) eachTile(grid, d, (i, row) => {
    const me = d.fire ? 'fogata' : d.st.kind, was = over.get(i); if (was && was.d.e !== d.e && !(inRow(was.d, d.x, d.y) && inRow(d, was.d.x, was.d.y))) add([was.me, me].sort().join(' y '), i);
    over.set(i, { d, me, back: !row && treeBehind(d) });
  });
  for (const i of grid.oreList ?? []) if (grid.ore[i] && !over.has(i) && oreHides(grid, i)) add('piedra tapando un edificio', i);
  for (const i of grid.drawnFront ?? []) if (grid.tree[i]) add('árbol tapando un edificio', i);
  for (let i = 0; i < grid.tree.length; i++) {
    const o = over.get(i), h = grid.herb?.[i], f = grid.flower?.[i];
    if (o) for (const [name, is] of [['árbol', grid.tree[i] && !o.back && o.me !== 'stash'], ['mata', grid.bush[i]], ['piedra', grid.ore?.[i]], ['planta', h], ['flor', f], ['campo', grid.farm[i]], ['cerca', grid.built[i] && grid.built[i] !== 14 && drawnAt(grid, i)]]) if (is) add(`${name} y ${o.me}`, i);
    if (h && !o && herbClash(grid, i, h)) add('planta encimada', i);
    if (f && !o && flowerClash(grid, i, f)) add('flor encimada', i);
    if (grid.bush[i] && !o && bushClash(grid, i, true)) add('mata encimada', i);
    // (un campo recién marcado, sin arar, todavía puede tener árboles: los están por talar)
    const here = [grid.tree[i], grid.bush[i], grid.ore?.[i], h, f, grid.farm[i] > 1].filter(Boolean).length; if (here > 1) add('dos en una casilla', i);
  }
  for (let i = 0; i < (grid.road?.length ?? 0); i++) if (grid.road[i] && onDig(grid, i)) add('camino sobre una casa cavada', i);
  for (let i = 0; i < grid.tree.length; i++) for (const [name, is] of [['árbol', (grid.tree[i] || grid.treeCutUntil[i]) && treeOnDen(grid, i)], ['mata', grid.bush[i] && bushOnDen(grid, i)], ['piedra', grid.ore?.[i] && oreOnDen(grid, i)]]) if (is) add(`${name} y casa cavada`, i);
  const rills = inRills(grid); for (const i of grid.oreList ?? []) if (grid.ore[i] && rills.has(i)) add('piedra en la crecida', i);
  for (const [name, l] of [['hormiguero', grid.anthills], ['madriguera', grid.burrows]]) for (const a of l ?? []) { const i = Math.floor(a.y) * grid.w + Math.floor(a.x), o = over.get(i); if (o && !a.dead && !a.gone) add(`${name} y ${o.me}`, i); }
  for (const i of new Set((grid.critters ?? []).filter(c => (c.k === 'parrot' || c.k === 'toucan') && !c.gone && c.home >= 0 && grid.tree[c.home]).map(c => c.home))) if (holeHidden(grid, i)) add('copa y hueco', i);
  for (const c of grid.critters ?? []) { const q = nestOf(c); if (q && nestCovered(grid, q.x, q.y)) add('nido y edificio', Math.floor(q.y) * grid.w + Math.floor(q.x)); }
  for (const q of buried(grid)) if (nestCovered(grid, q.x, q.y)) add('nido y edificio', Math.floor(q.y) * grid.w + Math.floor(q.x));
  for (const d of dungClashes(w, grid)) add('bosta encimada', Math.floor(d.y) * grid.w + Math.floor(d.x));
  return out;
}
