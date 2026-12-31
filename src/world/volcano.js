// Volcanes: conos raros en las zonas de montaña. Casi siempre duermen (una fumarola); de vez en cuando retumban
// un día entero y después entran en erupción. La lava sale del cráter y baja por la pendiente: quema lo que toca,
// prende fuego lo que tiene al lado y, al enfriarse, queda roca volcánica (basalto). Si toca el agua se enfría de golpe
// con una nube de vapor y se vuelve obsidiana, un vidrio negro que los aldeanos pican para tallar herramientas.
// La ceniza cae alrededor: unos días tapa el pasto y frena los cultivos; cuando se va, la tierra queda más fértil.
import { covered } from './drawn-room.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { hash } from '../core/rng.js';
import { B, FIRST_LAND } from './biomes.js';
import { isleTile } from './ice-isle.js';
import { meltIsle, ICE_COOL, SINK } from './ice-break.js?v=836';
import { FARM } from './farm.js';
import { BUILD } from './build.js';
import { ignite, fuelAt, fireNear, structures, charredBush } from './fire.js';
import { ORE, ORE_HITS } from './ores.js';
import { findPath } from '../ai/pathfinding.js';
import { burst } from '../core/fx.js';
import { singe } from './sear.js';
import { lavaBurns, craterHeat } from './lava-life.js';
import { gale } from './tornado.js';

export const CONE_R = 7;                              // radio del cono en casillas
export const LAVA_COOL = Math.round(TICKS_PER_DAY * 0.7);   // ticks que la lava sigue al rojo después de quedarse quieta
export const BASALT_DAYS = 200;                       // la roca volcánica tarda mucho en volver a ser tierra
const STEP = 6;                                       // la lava avanza cada 6 ticks
const SCALE = 70;                                     // altura del terreno → "espesor" de lava (para comparar superficies)
const ASH_R = 13;
const N8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 0.7], [-1, 1, 0.7], [1, -1, 0.7], [-1, -1, 0.7]];
const NAMES = ['Monte Ceniza', 'Cerro Brasa', 'Volcán Tizón', 'Pico Humeante', 'Monte Ascua', 'Cerro Negro', 'Volcán Rescoldo'];
const OBSTACLE = new Set(['storage', 'stash', 'camp']);      // el almacén es de piedra y la lava lo rodea (se pierde parte de lo guardado)
const ART = { hut: 'una casa', mill: 'el molino', healer: 'la casa de sanación', granary: 'el granero', barracks: 'el cuartel', dock: 'el muelle', smithy: 'la herrería', press: 'la prensa de aceite', lookout: 'la torre de vigía', rack: 'el secadero', market: 'el puesto de mercado', memorial: 'el memorial', shrine: 'un altar', pile: 'una zona de acopio' };

// ---- generación ----
// Sube el terreno en forma de cono con un cráter hundido arriba. Devuelve el volcán.
// El cono en el mundo tiene la misma forma que el dibujo: visto un poco de costado, el cráter arriba y la cara
// que se ve abriéndose hacia el sur hasta el pie. Así la lava que rebalsa baja por esa cara, casilla por casilla,
// y se ve correr ladera abajo. Detrás del cráter el terreno queda alto (la lava no se va para atrás).
export const CONE_RIM = 1.9, CONE_BASE = CONE_R * 0.95;
export const coneHalf = dy => { const f = Math.max(0, Math.min(1, dy / CONE_BASE)); return CONE_RIM + (CONE_R - CONE_RIM) * (1 - (1 - f) ** 1.6); };
export function raiseCone(map, sea, x, y, r = CONE_R) {
  const { W, H, elev, moist } = map, top = sea + (1 - sea) * 0.82, drop = (1 - sea) * 0.5, foot = top - drop;
  const gOff = Math.floor(hash(x, y, 4712) * 3) - 1;                                       // dónde caen las canaletas
  for (let dy = -4; dy <= Math.ceil(CONE_BASE) + 9; dy++) for (let dx = -r - 3; dx <= r + 3; dx++) {
    const nx = x + dx, ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
    const i = ny * W + nx, ax = Math.abs(dx);
    let target, k = 1;
    if (ax <= 1 && Math.abs(dy) <= 0) target = top - 0.012;                                   // el cráter
    else if (dy <= 0 && Math.hypot(dx, dy * 1.4) <= 3.2) target = top + 0.004 - (1 - sea) * 0.03 * Math.hypot(dx, dy);   // el borde de atrás, alto
    else if (dy > 0 && dy <= CONE_BASE + 0.5 && ax <= coneHalf(dy) + 0.5) {                   // la cara: baja hacia el pie y un poco hacia los costados
      const f = dy / CONE_BASE, side = ax / (coneHalf(dy) + 0.5);
      const g = Math.pow(0.5 + 0.5 * Math.cos((dx - gOff) * Math.PI * 2 / 4.5), 3) * Math.min(1, f * 2.5);   // canaletas: la lava baja en ríos, no en sábana
      target = top - 0.02 - drop * (0.8 * f + 0.3 * side + 0.22 * g);
    } else if (dy > 0 && dy <= CONE_BASE + 0.5 && ax <= coneHalf(dy) + 3.5) {                // flancos de la cara: siguen bajando hacia afuera, sin escalón
      const f = dy / CONE_BASE, side = ax / (coneHalf(dy) + 0.5);
      k = Math.min(1, (coneHalf(dy) + 4 - ax) / 1.5);
      target = Math.max(foot, top - 0.02 - drop * (0.8 * f + 0.3 * side));
    } else if (dy > CONE_BASE && dy <= CONE_BASE + 9) {                                      // al pie, hacia el frente: el terreno sigue bajando (la lava se aleja, no se estanca)
      const run = dy - CONE_BASE, wob = (hash(nx >> 1, ny >> 1, 4713) - 0.5) * 1.5, half = 4.5 - run * 0.3 + wob;
      if (ax > half + 2) continue;
      k = Math.min(1, (half + 2 - ax) / 2.5) * Math.min(1, (9.5 - run) / 3) * 0.9;
      target = Math.min(elev[i], foot - (1 - sea) * (0.025 * run + 0.015 * ax));
    } else {                                                                                 // alrededor: falda baja que se funde con el terreno
      const e = (dx / (r + 1.6)) ** 2 + ((dy - (CONE_BASE - r * 0.35)) / (r * 0.45 + 1.2)) ** 2;
      if (e > 1.6) continue;
      k = e < 1 ? 0.85 : (1.6 - e) / 0.6 * 0.85;
      target = Math.min(elev[i], foot + (1 - sea) * 0.02);
    }
    elev[i] = Math.max(0, Math.min(1, elev[i] * (1 - k) + target * k));
    moist[i] = Math.min(moist[i], 0.42);                                                    // laderas secas: sin bosque sobre el volcán
  }
}

// Volcanes del mundo: pocos (uno en un mapa mediano, a veces ninguno en uno chico), en lo alto y lejos del borde.
export function placeVolcanoes(map, sea) {
  const { W, H, elev, seed } = map, R = (a, b) => hash(a, b, seed + 4711);
  const area = W * H / (160 * 120);
  const want = area < 0.6 ? (R(1, 1) < 0.55 ? 1 : 0) : area > 1.5 ? 2 : 1;
  const out = [];
  for (let t = 0; t < 6000 && out.length < want; t++) {
    const x = 12 + Math.floor(R(t, 2) * (W - 24)), y = 12 + Math.floor(R(t, 3) * (H - 24)), i = y * W + x;
    const h = (elev[i] - sea) / (1 - sea);
    if (h < 0.5 - t / 12000 || out.some(v => Math.hypot(v.x - x, v.y - y) < 30)) continue;   // zona de montaña (afloja si no hay)
    let land = 0;                                                         // que el cono quede entero sobre tierra
    for (let k = 0; k < 12; k++) { const a = k / 12 * 6.28, j = Math.round(y + Math.sin(a) * CONE_R) * W + Math.round(x + Math.cos(a) * CONE_R); if ((elev[j] - sea) / (1 - sea) > 0.1) land++; }
    if (land < 12) continue;
    raiseCone(map, sea, x, y);
    out.push(newVolcano(x, y, out.length + Math.floor(R(t, 4) * 7), seed + t));
  }
  map.volcanoes = out;
  return out;
}

function newVolcano(x, y, k, s, tick = 0) {
  return { x, y, name: NAMES[k % NAMES.length], state: 'dormant', next: tick + Math.round((10 + hash(x, y, s) * 14) * TICKS_PER_DAY), until: 0, wind: hash(y, x, s) * 6.28, eruptions: 0 };
}

// ---- estado en la cuadrícula ----
export function initVolcano(grid) {
  const n = grid.w * grid.h;
  grid.lava ??= new Float32Array(n);        // espesor de lava fundida
  grid.lavaHeat ??= new Uint16Array(n);     // ticks hasta que se enfría
  grid.basalt ??= new Uint8Array(n);        // roca volcánica (días hasta volver a ser suelo)
  grid.ash ??= new Uint8Array(n);           // ceniza 0-100
  grid.fertile ??= new Uint8Array(n);       // días de tierra fértil después de la ceniza
  grid.quench ??= new Uint8Array(n);        // lava enfriada por el agua: obsidiana
  grid.lavaList ??= [];
  grid.volcanoes ??= (grid.map.volcanoes ?? []).map(v => ({ ...v }));
  grid.lavaDelta = new Float32Array(n);
  grid.lavaVX = new Float32Array(n); grid.lavaVY = new Float32Array(n);   // hacia dónde corre y cuánto (solo para dibujarla)
  for (const v of grid.volcanoes) clearCone(grid, v.x, v.y);
  markCones(grid);
}
// Casillas que tapa el dibujo del cono. 1 = el cono mismo: no se camina (el dibujo está en perspectiva y quien anduviera
// por ahí se vería flotando sobre la ladera o "saltando" a la cima). 2 = la falda de grava al pie: se camina, pero no
// crecen flores ni hay hormigueros.
export function markCones(grid) {
  const m = grid.cone = new Uint8Array(grid.w * grid.h), { rx, cy, ry } = SKIRT;
  for (const v of grid.volcanoes ?? []) {
    for (let dy = -2; dy <= Math.ceil(cy + ry); dy++) for (let dx = -Math.ceil(rx); dx <= Math.ceil(rx); dx++) {
      const x = v.x + dx, y = v.y + dy;
      if (!grid.inside(x, y)) continue;
      const i = y * grid.w + x, ax = Math.abs(dx);
      if (dy <= 0 ? ax <= 2 : dy <= 5 && ax <= coneHalf(dy) + 0.4) m[i] = 1;
      else if (!m[i] && ((dy > 0 && dy <= CONE_BASE + 1 && ax <= coneHalf(dy) + 1.5) || (dx / rx) ** 2 + ((dy - cy) / ry) ** 2 <= 1)) m[i] = 2;
    }
  }
  grid.coneDirty = true;
}
// Quien haya quedado parado sobre un cono (un volcán nuevo, o una partida de antes) baja a la casilla libre más cercana.
export function clearConeOfBeings(w, grid) {
  for (const e of w.query('Mover', 'Position')) {
    const p = w.get(e, 'Position'), x0 = Math.floor(p.x), y0 = Math.floor(p.y);
    if (!grid.inside(x0, y0) || grid.cone?.[y0 * grid.w + x0] !== 1) continue;
    let done = false;
    for (let r = 1; r < 20 && !done; r++) for (let dy = -r; dy <= r && !done; dy++) for (let dx = -r; dx <= r && !done; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !grid.passable(x0 + dx, y0 + dy)) continue;
      p.x = x0 + dx + 0.5; p.y = y0 + dy + 0.5; w.get(e, 'Mover').path.length = 0; done = true;
    }
  }
}
// Sobre el cono no crecen árboles ni quedan rocas sueltas: es ceniza y escoria.
// Suelo volcánico donde se apoya el cono: una elipse alrededor del pie (no detrás del cráter).
export const SKIRT = { rx: CONE_R + 1.8, cy: CONE_R * 0.95 + 0.2, ry: 2.6 };          // solo alrededor del pie
const CONE_MID = (SKIRT.cy + SKIRT.ry - 1.5) / 2, CONE_HALF = (SKIRT.cy + SKIRT.ry + 1.5) / 2;   // cono + falda, de arriba del cráter al pie
export function clearCone(grid, x, y) {
  const { rx, cy, ry } = SKIRT;
  for (let dy = -1; dy <= Math.ceil(cy + ry); dy++) for (let dx = -Math.ceil(rx); dx <= Math.ceil(rx); dx++) {
    const nx = x + dx, ny = y + dy;
    const onCone = dy >= -1 && dy <= CONE_BASE && Math.abs(dx) <= coneHalf(dy) + 1;          // el cono mismo
    if (!grid.inside(nx, ny) || (!onCone && (dx / rx) ** 2 + ((dy - cy) / ry) ** 2 > 1.05)) continue;
    const i = ny * grid.w + nx;
    if (grid.tree?.[i]) { grid.tree[i] = 0; grid.treeVersion = (grid.treeVersion ?? 0) + 1; }
    if (grid.cleared) grid.cleared[i] = 1;
    if (grid.bush?.[i]) { grid.bush[i] = 0; grid.berries[i] = 0; const k = grid.bushList.indexOf(i); if (k >= 0) grid.bushList.splice(k, 1); }
    if (grid.ore?.[i]) { grid.ore[i] = 0; const k = grid.oreList.indexOf(i); if (k >= 0) grid.oreList.splice(k, 1); }
  }
}

const isWater = (grid, i) => grid.map.bio[i] < FIRST_LAND && !(grid.lakeWet && grid.lakeId[i] >= 0 && !grid.lakeWet[i]);
export const lavaAt = (grid, i) => (grid.lava?.[i] ?? 0) > 0.02;
// Cuánto frena la ceniza (o ayuda la tierra fértil) a lo que crece en la casilla.
export function ashMul(grid, i) {
  if (!grid.ash) return 1;
  const a = grid.ash[i];
  return a > 25 ? 0.35 : a > 0 ? 0.75 : grid.fertile[i] ? 1.35 : 1;
}
// Pasto que aguanta una casilla de roca volcánica: casi nada recién enfriada, más a medida que se cubre de líquenes.
export const basaltGrass = (grid, i) => (grid.basalt?.[i] ? Math.max(0, 1 - grid.basalt[i] / (BASALT_DAYS * 0.6)) : 1);

// ¿Peligro cerca? Fuego, lava o un volcán en erupción (que se ve desde lejos). Devuelve la casilla o -1.
export function lavaNear(grid, x, y, r) {
  if (!grid.lavaList?.length) return -1;
  const cx = Math.floor(x), cy = Math.floor(y), R = Math.ceil(r);
  let best = -1, bd = r;
  for (let ty = Math.max(0, cy - R); ty <= Math.min(grid.h - 1, cy + R); ty++) for (let tx = Math.max(0, cx - R); tx <= Math.min(grid.w - 1, cx + R); tx++) {
    if (grid.lava[ty * grid.w + tx] <= 0.02) continue;
    const d = Math.hypot(tx + 0.5 - x, ty + 0.5 - y);
    if (d < bd) { bd = d; best = ty * grid.w + tx; }
  }
  return best;
}
export function eruptingNear(grid, x, y, r) {
  for (const v of grid.volcanoes ?? []) if (v.state === 'erupting' && Math.hypot(v.x + 0.5 - x, v.y + 0.5 - y) < r) return v.y * grid.w + v.x;
  return -1;
}
export const volcanoActive = grid => !!(grid.lavaList?.length || grid.volcanoes?.some(v => v.state === 'erupting'));

// ---- herramientas de Modo Dios ----
export function addVolcano(grid, map, sea, x, y) {
  if (x < 3 || y < 3 || x >= map.W - 3 || y >= map.H - 3) return null;
  if ((grid.volcanoes ?? []).some(v => Math.hypot(v.x - x, v.y - y) < CONE_R * 2)) return null;
  raiseCone(map, sea, x, y);
  const v = newVolcano(x, y, grid.volcanoes.length + 3, map.seed + x * 7 + y, grid.tickNow ?? 0);
  v.next = (grid.tickNow ?? 0) + 6 * TICKS_PER_DAY;
  grid.volcanoes.push(v); map.volcanoes = grid.volcanoes;
  clearCone(grid, x, y);                                                    // lo que había en el cono queda enterrado
  markCones(grid);
  if (map.painted) for (let i = 0; i < grid.cone.length; i++) if (grid.cone[i] && map.painted[i] === B.iceisle) map.painted[i] = B.frost;   // en la isla de hielo la roca del volcán atraviesa el hielo
  return v;
}
export function nearestVolcano(grid, x, y, r = 30) {
  let best = null, bd = r;
  for (const v of grid.volcanoes ?? []) { const d = Math.hypot(v.x - x, v.y - y); if (d < bd) { bd = d; best = v; } }
  return best;
}
export function triggerEruption(v, tick) {
  if (v.state === 'erupting') return false;
  v.state = 'erupting'; v.until = tick + Math.round(TICKS_PER_DAY * (0.35 + hash(v.x, tick, 5) * 0.3)); v.eruptions++;
  v.wind = hash(v.y, tick, 9) * 6.28;
  v.breach = Math.PI / 2 + (hash(v.x, tick, 13) - 0.5) * 2.4;   // por dónde rebalsa el cráter (hacia la cara que se ve): la lava baja por ese lado
  return true;
}

// ---- simulación ----
function structureMap(w, grid) {
  const m = new Map();
  if (!w) return m;
  for (const e of w.query('Structure', 'Position')) {
    const p = w.get(e, 'Position');
    m.set(Math.floor(p.y) * grid.w + Math.floor(p.x), e);
  }
  return m;
}
const obstacle = (w, e) => { const st = w.get(e, 'Structure'); return OBSTACLE.has(st.kind) || st.hall; };

const IN_LAVA = 120, BUSH_IN_LAVA = 60;                                 // ticks que aguanta de pie en la lava un árbol, y una mata de bayas
// La lava entra en una casilla: arrasa con lo que hay.
function engulf(w, grid, i, tick, sAt, news) {
  const torch = grid.fire && (grid.tree[i] || (grid.bush[i] && !charredBush(grid, i)));   // el árbol y la mata arden de pie en la lava; con el pie quemado, se hunden (consume, fire.js)
  if (torch) { if (!grid.fire[i]) ignite(grid, i, tick, grid.tree[i] ? 'tree' : 'bush'); const cap = grid.tree[i] ? IN_LAVA : BUSH_IN_LAVA; if (grid.fire[i] > cap) { if (grid.fireMax?.[i]) grid.fireMax[i] = Math.round(cap * grid.fireMax[i] / grid.fire[i]); grid.fire[i] = cap; } }   // le queda menos tiempo, y lo que ya subió el fuego se conserva
  else if (grid.tree[i]) { grid.tree[i] = 0; grid.treeVersion++; }
  if (grid.treeCutUntil[i]) { grid.treeCutUntil[i] = 0; if (grid.snag) grid.snag[i] = 0; }
  if (!torch) { grid.cleared[i] = 1; grid.planted[i] = 0; if (grid.fire?.[i]) grid.fire[i] = 0; }
  grid.grass[i] = 0;
  if (grid.flower?.[i]) { grid.flower[i] = 0; if (grid.nectar) grid.nectar[i] = 0; }
  if (torch) grid.berries[i] = 0;
  else if (grid.bush[i]) { grid.bush[i] = 0; grid.berries[i] = 0; const k = grid.bushList.indexOf(i); if (k >= 0) grid.bushList.splice(k, 1); }
  if (grid.farm[i]) { if (grid.farm[i] >= FARM.SOWN) news.crops = (news.crops ?? 0) + 1; grid.farm[i] = FARM.NONE; grid.growth[i] = 0; const k = grid.farmList.indexOf(i); if (k >= 0) grid.farmList.splice(k, 1); }
  if (grid.built[i]) { grid.built[i] = BUILD.NONE; grid.buildVersion++; }
  if (grid.plan[i]) { grid.plan[i] = 0; grid.planHave[i] = 0; const k = grid.planList.indexOf(i); if (k >= 0) grid.planList.splice(k, 1); grid.buildVersion++; }
  if (grid.ore[i]) { grid.ore[i] = 0; const k = grid.oreList.indexOf(i); if (k >= 0) grid.oreList.splice(k, 1); grid.oreVersion++; }
  grid.basalt[i] = 0; grid.ash[i] = 0;
  const e = sAt.get(i);
  if (e != null && w.has(e, 'Structure') && !obstacle(w, e)) {
    const kind = w.get(e, 'Structure').kind;
    w.destroy(e); grid.blocked[i] = 0; grid.buildVersion++; sAt.delete(i); news.destroyed = true;
    news.push(`La lava sepultó ${ART[kind] ?? 'un edificio'}`);
  }
}

// La lava se enfría: basalto, a veces una roca suelta; obsidiana si la templó el agua (o la lluvia, o un borde fino).
function solidify(grid, i, rng, rain) {
  const quench = grid.quench[i];
  grid.lava[i] = 0; grid.lavaHeat[i] = 0; grid.quench[i] = 0; grid.lavaVX[i] = grid.lavaVY[i] = 0;
  grid.basalt[i] = BASALT_DAYS; grid.lavaRock = true;
  const r = rng();
  const kind = quench || (rain && r < 0.1) || r < 0.04 ? ORE.OBSIDIAN : r < 0.16 ? ORE.ROCK : 0;
  if (kind && !grid.ore[i] && !covered(grid, i)) {                        // nunca encima del dibujo de un edificio
    grid.ore[i] = kind; grid.oreLeft[i] = ORE_HITS[kind]; grid.oreList.push(i); grid.oreVersion++;
  }
  return kind === ORE.OBSIDIAN;
}

function emitAsh(grid, v, amount) {
  const cx = v.x + Math.cos(v.wind) * 4, cy = v.y + Math.sin(v.wind) * 4;   // el viento la lleva hacia un lado
  for (let dy = -ASH_R; dy <= ASH_R; dy++) for (let dx = -ASH_R; dx <= ASH_R; dx++) {
    const x = Math.round(cx + dx), y = Math.round(cy + dy);
    if (!grid.inside(x, y)) continue;
    const d = Math.hypot(dx, dy) / ASH_R;
    if (d >= 1) continue;
    const i = y * grid.w + x;
    if (grid.map.bio[i] < FIRST_LAND || grid.lava[i] > 0.02 || ((x - v.x) / SKIRT.rx) ** 2 + ((y - v.y - CONE_MID) / CONE_HALF) ** 2 < 1) continue;   // en el cono la ceniza rueda y no se queda
    grid.ash[i] = Math.min(100, grid.ash[i] + Math.round(amount * (1 - d) * (0.6 + hash(x, y, grid.ash[i]) * 0.8)));
    if (grid.ash[i] > 40) grid.grass[i] *= 0.8;                              // el pasto queda tapado
  }
}

// Daño a quien pisa lava (casi siempre mortal) o está pegado a ella.
function burnBeings(w, grid) {
  for (const e of w.query('Health', 'Position')) {
    const p = w.get(e, 'Position'), x = Math.floor(p.x), y = Math.floor(p.y), i = y * grid.w + x;
    if (!grid.inside(x, y) || w.get(e, 'Mover')?.aloft) continue;
    let dmg = grid.lava[i] > 0.02 ? 25 : 0;
    if (!dmg && craterHeat(grid, p.x, p.y)) dmg = 5;                      // en la punta, con el volcán echando lava
    if (!dmg) for (const [dx, dy] of N8) { const j = i + dy * grid.w + dx; if (grid.inside(x + dx, y + dy) && grid.lava[j] > 0.3) { dmg = 0.8; break; } }
    if (!dmg) continue;
    const h = w.get(e, 'Health'); h.hp -= dmg;
    if (dmg >= 5) singe(h, grid.tickNow ?? 0, dmg >= 25 ? 0.3 : 0.12);      // se prende y se va chamuscando (se ve)
    if (h.hp <= 0) h.cause = 'lava';
  }
}

export function volcanoSystem(grid, rng, tick, w = null) {
  if (!grid.lava) initVolcano(grid);
  const res = { news: [] };
  if (tick % 100 === 0) grid.obsidianCount = grid.oreList?.reduce((n, i) => n + (grid.ore[i] === ORE.OBSIDIAN), 0) ?? 0;
  // Cada volcán: dormido → retumba (un día) → erupción → dormido otra vez por muchos días.
  for (const v of grid.volcanoes) {
    if (v.state === 'dormant' && tick >= v.next - TICKS_PER_DAY) { v.state = 'rumbling'; res.news.push(`El ${v.name} retumba: sale más humo del cráter y tiembla la tierra`); res.rumble = v; }
    else if (v.state === 'rumbling' && tick >= v.next) { triggerEruption(v, tick); }
    if (v.state === 'erupting' && !v.announced) { v.announced = true; res.news.push(`¡Erupción del ${v.name}! La lava baja por la ladera`); res.erupt = v; }
    if (v.state === 'erupting') {
      if (tick >= v.until) {
        v.state = 'dormant'; v.announced = false; v.next = tick + Math.round((18 + rng() * 22) * TICKS_PER_DAY);
        res.news.push(`El ${v.name} se calmó: la lava se va enfriando`);
      } else if (tick % STEP === 0) {
        const c = v.y * grid.w + v.x;
        grid.lava[c] += 0.65 + rng() * 0.35;                                   // el cráter escupe lava
        grid.lavaHeat[c] = LAVA_COOL;
        if (!grid.lavaList.includes(c)) grid.lavaList.push(c);
        if (tick % 30 === 0) { emitAsh(grid, v, 2); grid.volcVersion = (grid.volcVersion ?? 0) + 1; }
      }
    }
  }
  if (tick % STEP || !grid.lavaList.length) return res.news.length ? res : null;

  // Flujo: cada casilla con más lava de la que retiene la pasa a sus vecinas más bajas.
  const W = grid.w, { lava, lavaHeat, lavaDelta: delta, lavaVX: vx, lavaVY: vy } = grid, elev = grid.map.elev, rain = grid.weather === 'rain' || grid.weather === 'snow';
  const sAt = structureMap(w, grid), touched = new Set(), news = [];
  const craters = new Map((grid.volcanoes ?? []).map(v => [v.y * W + v.x, v]));
  for (const i of grid.lavaList) {
    vx[i] *= 0.85; vy[i] *= 0.85;
    let keep = 0.3 + (lavaHeat[i] / LAVA_COOL) * 0.2;
    const vol = lava[i] + delta[i];
    if (vol <= keep * 0.35) continue;
    const x = i % W, y = (i / W) | 0, surf = elev[i] * SCALE + lava[i];
    let sum = 0, top = 0; const lower = [];
    const crater = craters.get(i);
    for (const [dx, dy, wt] of N8) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= grid.h) continue;
      if (crater && Math.cos(Math.atan2(dy, dx) - (crater.breach ?? 0)) < 0.5) continue;   // del cráter sale solo por la brecha
      const j = ny * W + nx;
      if (grid.map.peak?.[j]) continue;                                      // los picos de la isla de hielo: los rodea
      if (isWater(grid, j)) {                                                // agua: la lava se templa de golpe
        if (!grid.quench[i]) { grid.quench[i] = 1; burst(nx + 0.5, ny + 0.5, 'steam'); res.steam = (res.steam ?? 0) + 1; }
        continue;
      }
      const e = sAt.get(j);
      if (e != null && obstacle(w, e)) continue;
      const s2 = elev[j] * SCALE + lava[j];
      if (s2 < surf) { const d = ((surf - s2) * wt) ** 2; lower.push([j, d]); sum += d; top = Math.max(top, surf - s2); }   // al cuadrado: la lava corre por la pendiente más fuerte (ríos de lava)
    }
    if (grid.quench[i]) { lavaHeat[i] = Math.min(lavaHeat[i], 40); delta[i] -= Math.max(0, vol - keep) * 0.6; touched.add(i); continue; }   // al borde del agua se frena y se vuelve vidrio
    if (top > 1.2) keep *= 0.35;                                          // en la ladera empinada la lava no se queda: corre
    if (!sum || vol <= keep) continue;
    const move = Math.min(vol - keep, top * 0.5) * 0.6;
    for (const [j, d] of lower) { const m = move * d / sum; delta[j] += m; touched.add(j); vx[i] += (j % W - x) * m * 0.15; vy[i] += (((j / W) | 0) - y) * m * 0.15; }
    delta[i] -= move; touched.add(i);
  }
  for (const j of touched) {
    const was = lava[j];
    lava[j] = Math.max(0, lava[j] + delta[j]);
    if (delta[j] > 0.012) lavaHeat[j] = LAVA_COOL;                    // mientras le sigue llegando lava, sigue al rojo
    delta[j] = 0;
    if (was <= 0.02 && lava[j] > 0.02) { grid.lavaList.push(j); engulf(w, grid, j, tick, sAt, news); }
  }
  // Enfriamiento, y lo que la lava prende fuego al lado.
  const next = [];
  let obsidian = 0, fuelMap = null; const sunk = [];
  for (const i of new Set(grid.lavaList)) {
    if (grid.map.bio[i] < FIRST_LAND && !(grid.lakeId?.[i] >= 0 && !grid.lakes?.[grid.lakeId[i]]?.sea)) { lava[i] = lavaHeat[i] = grid.quench[i] = 0; vx[i] = vy[i] = 0; continue; }   // ahí abajo ya hay mar: se hundió
    const ice = isleTile(grid.map, i);
    lavaHeat[i] = Math.max(0, lavaHeat[i] - STEP * (ice ? ICE_COOL : rain ? 2 : 1));
    if (ice) {                                                          // sobre el hielo no se hace roca: lo derrite y se hunde
      if (rng() < 0.07) burst(i % W + 0.5, ((i / W) | 0) + 0.4, 'steam');
      if (lavaHeat[i] && lava[i] > 0.02) { next.push(i); continue; }
      if (tick % SINK) { lava[i] = Math.max(lava[i], 0.03); next.push(i); continue; }   // ya negra, espera a abrirse junto con las de al lado
      lava[i] = 0; grid.quench[i] = 0; vx[i] = vy[i] = 0; sunk.push(i); continue;
    }
    if (!lavaHeat[i] || lava[i] <= 0.02) { if (solidify(grid, i, rng, rain)) obsidian++; continue; }
    next.push(i);
    if (rng() < 0.25) {
      const [dx, dy] = N8[(rng() * 8) | 0], x = i % W + dx, y = ((i / W) | 0) + dy, j = y * W + x;
      if (grid.inside(x, y) && !lava[j] && grid.fire) { const f = fuelAt(grid, j, tick, fuelMap ??= structures(w, grid)); if (f) ignite(grid, j, tick, f); }
    }
  }
  grid.lavaList = next;
  if (sunk.length) { meltIsle(grid, sunk, tick); res.land = true; grid.lavaSunk = true; }
  grid.volcVersion = (grid.volcVersion ?? 0) + 1;                       // el dibujo de la roca y la ceniza se rehace
  if (w) burnBeings(w, grid);
  lavaBurns(w, grid, tick);                                             // las criaturas chicas, los insectos y los cuerpos
  if (obsidian) res.obsidian = obsidian;
  if (news.length) res.news.push(...new Set(news));
  if (news.crops) grid.lavaCrops = (grid.lavaCrops ?? 0) + news.crops;          // se cuenta todo junto al final
  if (news.destroyed) res.destroyed = true;
  if (!grid.lavaList.length && grid.lavaWas) {
    res.cooled = true;
    if (grid.lavaSunk) res.news.push('La lava derritió el hielo y se hundió: quedó un agujero de mar');
    if (grid.lavaRock || !grid.lavaSunk) res.news.push(`La lava ya se enfrió: quedó roca volcánica${grid.lavaCrops ? ` y se perdieron ${grid.lavaCrops} ${grid.lavaCrops > 1 ? 'campos sembrados' : 'campo sembrado'}` : ''}${grid.obsidianCount ? '. Donde la lava se templó brilla la obsidiana' : ''}`);
    grid.lavaCrops = 0; grid.lavaSunk = grid.lavaRock = false;
  }
  grid.lavaWas = grid.lavaList.length > 0;
  return res.news.length || res.destroyed || res.cooled || res.obsidian || res.land ? res : null;
}

// Una vez por día: la ceniza se va (la lluvia la lava antes) y deja la tierra fértil; la roca se cubre de vida muy despacio.
export function ashSystem(grid, tick) {
  if (!grid.ash || tick % TICKS_PER_DAY !== 600) return;
  const wet = grid.weather === 'rain';
  for (let i = 0; i < grid.ash.length; i++) {
    if (grid.ash[i]) { grid.ash[i] = Math.max(0, grid.ash[i] - (wet ? 30 : 14)); if (!grid.ash[i]) grid.fertile[i] = 40; }
    else if (grid.fertile[i]) grid.fertile[i]--;
    if (grid.basalt[i] && !grid.lava[i]) grid.basalt[i]--;
  }
  grid.volcVersion = (grid.volcVersion ?? 0) + 1;
}

// ---- la aldea frente al volcán ----
// El líder ordena evacuar si el volcán retumba cerca del pueblo (o la lava ya baja hacia él). Se refugian lejos, del lado
// contrario al cráter, y vuelven cuando todo se enfrió. Si la lava les quemó las casas, las vuelven a levantar.
const EVAC_R = 18;
export function evacSystem(w, grid, v, tick) {
  if (!v?.center || tick % 50) return null;
  const [cx, cy] = v.center;
  if (!v.evac) {
    for (const vol of grid.volcanoes ?? []) {
      const d = Math.hypot(vol.x - cx, vol.y - cy);
      const near = vol.state === 'erupting' ? d < EVAC_R : vol.state === 'rumbling' ? d < EVAC_R - 5 : false;   // si retumba, solo se van los que están al pie
      if (!near) continue;
      const to = refuge(grid, cx, cy, vol);
      if (!to) continue;
      v.evac = { to, vx: vol.x, vy: vol.y, since: tick, name: vol.name };
      return `${vol.state === 'rumbling' ? `El ${vol.name} retumba y el líder no quiere arriesgarse` : `¡El ${vol.name} entró en erupción!`}: la aldea abandona sus casas y se refugia lejos del volcán`;
    }
    const l = lavaNear(grid, cx + 0.5, cy + 0.5, 9);                    // lava cerca sin que lo pida un volcán: la que quedó de antes, o la que echó quien juega
    if (l >= 0) {
      const from = { x: l % grid.w, y: (l / grid.w) | 0 }, to = refuge(grid, cx, cy, from);
      if (to) { v.evac = { to, vx: from.x, vy: from.y, since: tick, name: 'lava', spill: true }; return '¡La lava llega al pueblo! La aldea abandona sus casas y se refugia lejos'; }
    }
    return null;
  }
  if (v.evac.rad || v.evac.safe) return null;                           // se van por la radiación o a un lugar más seguro: eso lo llevan radiation.js y safe-place.js
  const ev = v.evac, vol = (grid.volcanoes ?? []).find(o => o.x === ev.vx && o.y === ev.vy);
  const calm = (!vol || vol.state === 'dormant') && lavaNear(grid, cx + 0.5, cy + 0.5, 10) < 0;
  if (!calm) { ev.calmSince = null; return null; }
  ev.calmSince ??= tick;
  if (tick - ev.calmSince < TICKS_PER_DAY * 0.15) return null;         // esperan un rato a que se enfríe
  v.evac = null;
  v.resettled = (v.resettled ?? 0) + 1;
  return ev.spill ? 'La lava se enfrió: la gente vuelve a la aldea y levanta lo que se llevó' : 'Pasó la erupción: la gente vuelve a la aldea y levanta lo que se llevó la lava';
}
// Lugar seguro: a 26+ casillas del cráter, alejándose desde la aldea, al que se pueda llegar caminando.
function refuge(grid, cx, cy, vol) {
  const dx = cx - vol.x, dy = cy - vol.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
  for (const ang of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.6, -1.6])
    for (const dist of [Math.max(8, 28 - d), Math.max(6, 22 - d), 12]) {
      const c = Math.cos(ang), s = Math.sin(ang), tx = Math.round(cx + (ux * c - uy * s) * dist), ty = Math.round(cy + (ux * s + uy * c) * dist);
      if (!grid.passable(tx, ty) || Math.hypot(tx - vol.x, ty - vol.y) < 16) continue;
      if (findPath(grid, cx, cy, tx, ty, { maxNodes: 5000 })) return [tx, ty];
    }
  return null;
}

// ¿Peligro cerca? Fuego, un tornado, lava, o un volcán en erupción (que se ve y se oye desde lejos). Devuelve la casilla o -1.
export function hazardNear(grid, x, y, r) {
  const f = fireNear(grid, x, y, r);
  if (f >= 0) return f;
  const g = gale(grid, x, y, r + 1);                                     // un tornado, o el rayo que recién cayó
  if (g && grid.inside(Math.floor(g.x), Math.floor(g.y))) return Math.floor(g.y) * grid.w + Math.floor(g.x);
  const l = lavaNear(grid, x, y, r);
  return l >= 0 ? l : eruptingNear(grid, x, y, r + 9);
}
