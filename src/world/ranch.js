import { finishSteps } from '../core/slices.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { BUILD, placePlan } from './build.js';
import { lifeStage } from '../entities/spawn.js';
import { SPECIES } from '../data/species.js';
import { layEgg } from '../systems/reproduction.js';
import { fitPen, penGate, penTiles, penShapes } from './pen-shape.js';
import { fellYard, penYard } from './pen-yard.js';
import { shunned } from './shunned.js';
import { dropLost } from './drive.js?v=951';
import { pastureDays, penTrough, penWater, rainIn } from './troughs.js';
import { landField, wallMask, buildingsOf, behindDen } from './townplan.js';

export const KEEP_CHICKENS = 8;   // con menos gallinas que esto, los huevos fecundados se dejan empollar

// Ganadería: corrales detectados solos (zonas cerradas por cercas o muros con al menos una puerta),
// vacas domadas (componente Livestock), leche que se repone y elección de qué vaca carnear.
const MAX_PEN = 300;              // más grande que esto no es un corral, es el campo abierto
export const TILES_PER_COW = 5;   // espacio que necesita cada vaca

// Encuentra los corrales: desde cada puerta, rellena hacia los lados sin cruzar cercas, muros ni puertas.
export function detectPens(grid) {
  const W = grid.w, n = W * grid.h;
  grid.pen = new Int16Array(n).fill(-1);
  grid.pens = [];
  const wallish = i => grid.built[i] === BUILD.FENCE || grid.built[i] === BUILD.WALL || grid.built[i] === BUILD.GATE;
  const seen = new Uint8Array(n);
  for (let g = 0; g < n; g++) {
    if (grid.built[g] !== BUILD.GATE) continue;
    const gx = g % W, gy = (g / W) | 0;
    if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => grid.inside(gx + dx, gy + dy) && grid.built[(gy + dy) * W + gx + dx] === BUILD.FENCE)) continue;   // portón de muralla: el pueblo no es un corral
    let inner = null;                                                        // de los dos lados de la puerta, el corral es el más chico: si afuera cierran el mar o la roca, eso es campo (v382)
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const sx = gx + dx, sy = gy + dy, s = sy * W + sx;
      if (!grid.inside(sx, sy) || seen[s] || wallish(s) || !grid.terrainPassable(sx, sy)) continue;
      const tiles = [s], stack = [s];
      seen[s] = 1;
      let open = false;
      while (stack.length) {
        const c = stack.pop(), cx = c % W, cy = (c / W) | 0;
        for (const [ex, ey] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const x = cx + ex, y = cy + ey;
          if (!grid.inside(x, y)) { open = true; continue; }
          const i = y * W + x;
          if (seen[i] || wallish(i) || !grid.terrainPassable(x, y)) continue;
          seen[i] = 1; tiles.push(i); stack.push(i);
        }
        if (tiles.length > MAX_PEN) { open = true; break; }
      }
      if (open) continue;
      if (!inner || tiles.length < inner.length) inner = tiles;
    }
    if (!inner) continue;
    const id = grid.pens.length, tiles = inner;
    for (const i of tiles) grid.pen[i] = id;
    grid.pens.push({ id, tiles, gate: g, cap: Math.max(1, Math.floor(tiles.length / TILES_PER_COW)), cows: 0 });
  }
}

export const penOf = (grid, p) => grid.pen?.[Math.floor(p.y) * grid.w + Math.floor(p.x)] ?? -1;

// ¿Le queda pasto cerca, adentro de su corral?
function pasture(grid, p) {
  const x = Math.floor(p.x), y = Math.floor(p.y), pen = penOf(grid, p);
  let sum = 0;
  for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) if (grid.inside(x + dx, y + dy)) { const i = (y + dy) * grid.w + x + dx; if (grid.pen[i] === pen && grid.grass[i] > 0.2) sum += grid.grass[i]; }
  return sum > 1;
}
// Cada medio día de juego: corrales al día, leche, y listas de trabajo para los aldeanos.
export function ranchSystem(w, grid, tick, towns = []) {
  if (tick % 50) return;
  if (grid.pensVersion !== grid.buildVersion) { detectPens(grid); grid.pensVersion = grid.buildVersion; fellYard(grid, penYard(grid)); }
  for (const pen of grid.pens) pen.cows = 0;
  dropLost(w);
  rainIn(grid);
  const hungry = [], hay = [], dry = [], milkable = [], shearable = [], byPen = new Map();
  let chickens = 0;
  for (const e of [...w.query('Livestock', 'Health')]) {
    const ls = w.get(e, 'Livestock'), p = w.get(e, 'Position'), pen = penOf(grid, p);
    if (ls.led) continue;
    if (pen < 0 && !ls.penned && ls.tameUntil > tick) continue;          // mansa, a medio camino del corral: esperan que alguien vuelva por ella
    if (pen < 0) { w.remove(e, 'Livestock'); continue; }               // quedó fuera: vuelve a ser salvaje
    ls.penned = true;                                                  // a salvo de los lobos
    grid.pens[pen].cows++;
    (byPen.get(pen) ?? byPen.set(pen, []).get(pen)).push(e);
    const id = w.get(e, 'Species').id, adult = lifeStage(w, e) !== 'young', adultFemale = w.get(e, 'Sex').sex === 'F' && adult;
    const fed = w.get(e, 'Needs').hunger > 0.4 && (w.get(e, 'Needs').thirst ?? 1) > 0.25;   // con sed tampoco da leche, ni lana, ni huevos
    if ((w.get(e, 'Needs').thirst ?? 1) < 0.45 && !penWater(grid, pen)) dry.push(e);   // le tienen que traer agua (ai/jobs/pen-jobs.js)
    if (id === 'cow' || id === 'goat') {                               // leche (vacas y cabras)
      if (adultFemale && fed) ls.milk = Math.min(1.5, ls.milk + 50 / TICKS_PER_DAY);
      if (adultFemale && ls.milk >= 1) milkable.push(e);
    } else if (id === 'sheep') {                                       // lana: crece en 2 días
      if (adult && fed) ls.wool = Math.min(1.2, (ls.wool ?? 0) + 25 / TICKS_PER_DAY);
      if (adult && ls.wool >= 1) shearable.push(e);
    } else if (id === 'chicken') {                                     // un huevo por día en el nido
      chickens++;
      if (adultFemale && fed) { ls.lay = (ls.lay ?? 0) + 50 / TICKS_PER_DAY; if (ls.lay >= 1) { ls.lay = 0; layEgg(w, e, tick, false); } }
    }
    if (w.get(e, 'Needs').hunger < 0.45 && !(penTrough(grid, pen, 'food')?.v > 0.5) && pastureDays(w, grid, pen) < 0.5 && (w.get(e, 'Needs').hunger < 0.2 || tick - (grid.pens[pen].bareAt ?? -1e9) < TICKS_PER_DAY / 2)) hungry.push(e);   // trigo en la mano: solo si no hay otra cosa
    if (id !== 'chicken' && w.get(e, 'Needs').hunger < 0.55 && !pasture(grid, p)) hay.push(e);   // el corral quedó pelado: hay que traerle pasto de afuera
  }
  // Carnear: los viejos; si el corral se llena, primero los machos de sobra y después los de más edad; y si el pueblo pasa hambre, también lo que sobra.
  // De cada especie queda siempre con qué criar (spareHerd): comerse a los últimos es quedarse sin rebaño.
  const cull = [];
  for (const [pen, cows] of byPen) {
    for (const e of cows) if (lifeStage(w, e) === 'old') cull.push(e);
    const own = (grid.maker?.[grid.pens[pen].gate] || 1) - 1, lean = towns.find(v => (v.id ?? 0) === own)?.lowFood === 2;
    let extra = lean ? Infinity : cows.length - grid.pens[pen].cap;
    if (extra <= 0) continue;
    for (const e of spareHerd(w, cows.filter(e => !cull.includes(e)))) { if (extra-- <= 0) break; cull.push(e); }
  }
  // Huevos del corral: los sin fecundar se recogen siempre; los fecundados, solo si ya hay gallinas de sobra.
  const eggs = [];
  for (const egg of w.query('Egg', 'Position')) {
    const g = w.get(egg, 'Egg');
    if (penOf(grid, w.get(egg, 'Position')) < 0) continue;
    if (g.bad) continue;                                                 // podrido o roto: no sirve para comer
    if (!g.fertile || chickens >= KEEP_CHICKENS) eggs.push(egg);
  }
  grid.ranch = { hungry, hay, dry, milkable, shearable, eggs, chickens, cull, room: grid.pens.some(p => p.cows < p.cap), count: grid.pens.reduce((a, p) => a + p.cows, 0) };
}

// Los que sobran: de cada especie queda un macho y dos hembras, los más jóvenes. Primero los machos de sobra y después los de más edad; las preñadas, nunca.
export function spareHerd(w, cows) {
  const kin = {}, spare = [];
  for (const e of cows) if (lifeStage(w, e) === 'adult') (kin[w.get(e, 'Species').id] ??= []).push(e);
  for (const L of Object.values(kin)) {
    L.sort((a, b) => w.get(a, 'Age').ticks - w.get(b, 'Age').ticks);
    const M = L.filter(e => w.get(e, 'Sex').sex === 'M'), F = L.filter(e => w.get(e, 'Sex').sex !== 'M');
    spare.push(...M.slice(1).map(e => [0, e]), ...F.slice(2).filter(e => !w.has(e, 'Pregnancy')).map(e => [1, e]));
  }
  return spare.sort((a, b) => a[0] - b[0] || w.get(b[1], 'Age').ticks - w.get(a[1], 'Age').ticks).map(s => s[1]);
}

// Los corrales de un pueblo: los que tiene cerca del centro.
export const pensOf = (grid, v) => (grid.pens ?? []).filter(p => v.center && Math.hypot(p.gate % grid.w - v.center[0], ((p.gate / grid.w) | 0) - v.center[1]) < 40);

// Corral con lugar libre más cercano a (x, y).
export function penWithRoom(grid, x, y) {
  let best = null, bd = Infinity;
  for (const pen of grid.pens) {
    if (pen.cows + (pen.coming ?? 0) >= pen.cap) continue;
    const d = Math.hypot((pen.gate % grid.w) - x, ((pen.gate / grid.w) | 0) - y);
    if (d < bd) { bd = d; best = pen; }
  }
  return best;
}

// La aldea traza sola un corral (cerca con una puerta) cuando ya tiene gente para cuidarlo, y otro más cuando se llena.
// El sitio: un claro cerca del pueblo, si se puede en su territorio, y lejos de las camas, con la puerta mirando al centro. La forma, en pen-shape.js.
export function planPens(...args) { return finishSteps(planPens.parts(...args)); }
planPens.parts = function* (w, grid, village, tick, adults) {
  if (tick % 300 || village.auto === false || !village.center || adults < 4 || (!village.rooted && adults < 20) || tick < (village.penAt ?? 0)) return null;   // un pueblo grande deja el lugar marcado apenas llega: después las casas y los campos ocupan todo lo que hay cerca
  const vid = village.id ?? 0, [cx, cy] = village.center;
  if (grid.planList.some(i => (grid.plan[i] === BUILD.FENCE || grid.plan[i] === BUILD.GATE) && grid.planOwner[i] === vid)) return null;   // ya hay uno en obra
  const mine = pensOf(grid, village);
  const want = 1 + (adults >= 14 ? 1 : 0) + (adults >= 26 ? 1 : 0);
  if (mine.length >= want || (mine.length && mine.some(p => p.cows < p.cap))) return null;   // el que hay todavía tiene lugar
  const { D } = landField(grid, village.center, 48, village.id ?? 0), mask = wallMask(grid, village), homes = buildingsOf(grid, village), G = grid.w, spots = [];
  let scanned = 0;
  for (let oy = cy - 36; oy <= cy + 36; oy++) for (let ox = cx - 36; ox <= cx + 36; ox++) {   // cerca caminando, con pasto, sin comerse el campo ni la calle
    if (!(scanned++ % 256)) yield;
    const mx = ox, my = oy, d = grid.inside(mx, my) ? D[my * G + mx] : Infinity;
    if (d === Infinity || d < 7 || shunned(village, mx, my, 9, tick)) continue;
    let s = d + (mask && !mask[my * G + mx] ? 8 : 0) + (grid.terr && grid.terr[my * G + mx] !== vid ? 10 : 0) + behindDen(grid, village.center, mx, my), home = Infinity;
    for (const [x, y, kind] of homes) { const g = Math.max(Math.abs(x - mx), Math.abs(y - my)); home = Math.min(home, g); if (kind === 'hut' && g < 7) s += (7 - g) * 3; }   // el olor, lejos de las camas
    if (home > 10) s += (home - 10) * 2;
    for (const [x, y] of village.fields ?? []) s += Math.max(0, 11 - Math.hypot(x - mx, y - my)) * 4;
    for (const p of mine) s += Math.max(0, Math.hypot(p.gate % G - mx, ((p.gate / G) | 0) - my) - 9) * 0.4;   // un corral al lado del otro
    spots.push([s - (grid.grassMax(my * G + mx) > 0.8 ? 3 : 0), ox, oy]);
  }
  yield;
  spots.sort((a, b) => a[0] - b[0]);
  let tries = 0;
  for (const small of [false, true, 'tiny']) {
    if (!spots.length) break;
    yield* penShapes.parts(small);
    for (const [, ox, oy] of spots) {       // sin un claro grande, uno más chico
      if (!(tries++ % 8)) yield;
      const f = fitPen(grid, ox, oy, undefined, small ? 40 : 6, small);                                         // una forma despareja que entre ahí, con una casilla de aire alrededor
      if (!f) continue;
      const g = penGate(f, ox, oy, [cx, cy]), t = penTiles(grid, f, ox, oy), gate = (oy + g[1]) * G + ox + g[0];
      fellYard(grid, t.yard);                                                  // despejan el terreno: sin árboles ni tocones adentro, ni una copa que tape la cerca
      for (const i of t.ring) placePlan(grid, i % G, (i / G) | 0, i === gate ? BUILD.GATE : BUILD.FENCE, vid);
      return 'La aldea trazó un corral para criar animales';
    }
  }
  village.penAt = tick + 1800;                                               // no hay lugar: miran otra vez más tarde
  return null;
}
