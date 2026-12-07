// Agua dinámica: los lagos y estanques del interior tienen agua dulce que se gasta y se repone.
// Con un "bote de pintura" (flood fill) se juntan las casillas de agua conectadas en cuerpos de agua.
// El que toca el borde del mapa (o es enorme) es el mar: agua salada que nadie bebe y que no cambia.
// Los demás son lagos: su nivel (0-100 %) baja cuando beben los animales y con el sol, y sube con la lluvia
// y el deshielo. Al bajar, el lago se achica desde la orilla hacia el centro y puede quedar seco.
import { FIRST_LAND } from './biomes.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { seasonIndex, snowCover, SEASON_DAYS } from './seasons.js';
import { hash } from '../core/rng.js';

const UNITS_PER_TILE = 12;                               // tragos que guarda cada casilla de lago llena
const EVAP = [0.08, 0.2, 0.07, 0.01];                   // % por hora en día despejado: primavera, verano, otoño, invierno
const RAIN = 0.7, SNOW = 0.15, MELT = 0.8;              // % por hora que suma la lluvia, la nieve y el deshielo
const NAMES = ['Claro', 'Sereno', 'Azul', 'del Ciervo', 'Hondo', 'de los Juncos', 'Espejo', 'Verde', 'de la Garza', 'Quieto', 'del Sauce', 'Escondido'];

// Recorre el mapa y arma los cuerpos de agua. Si ya había lagos, el nuevo hereda el nivel del que ocupaba su lugar.
export function initLakes(grid) {
  const { map } = grid, { W, H, bio } = map, N = W * H;
  const old = grid.lakes, oldId = grid.lakeId;
  const id = new Int16Array(N).fill(-1), rank = new Uint8Array(N);
  const lakes = [], stack = [];
  for (let s = 0; s < N; s++) {
    if (id[s] !== -1 || bio[s] >= FIRST_LAND) continue;
    const k = lakes.length, tiles = [];
    let border = false;
    id[s] = k; stack.push(s);
    while (stack.length) {                                                // flood fill (4 vecinos)
      const i = stack.pop(), x = i % W, y = (i / W) | 0;
      tiles.push(i);
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1) border = true;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1])
        if (j >= 0 && id[j] === -1 && bio[j] < FIRST_LAND) { id[j] = k; stack.push(j); }
    }
    const sea = border || tiles.length > N * 0.06;
    const fishMax = sea ? 0 : Math.max(3, Math.round(tiles.length * 0.8));   // peces que caben en el lago
    lakes.push({ id: k, sea, tiles, size: tiles.length, level: 100, maxRank: 0, shown: -1, fishMax, fish: fishMax,
      name: sea ? 'Mar' : `${tiles.length < 30 ? 'Estanque' : 'Lago'} ${NAMES[Math.floor(hash(tiles[0], tiles.length, map.seed) * NAMES.length)]}` });
  }
  // Profundidad de cada casilla de lago contada desde la orilla (1 = pegada a tierra): marca por dónde se seca primero.
  const q = [];
  for (const L of lakes) {
    if (L.sea) continue;
    for (const i of L.tiles) {
      const x = i % W, y = (i / W) | 0;
      if ((x > 0 && bio[i - 1] >= FIRST_LAND) || (x < W - 1 && bio[i + 1] >= FIRST_LAND) || (y > 0 && bio[i - W] >= FIRST_LAND) || (y < H - 1 && bio[i + W] >= FIRST_LAND)) { rank[i] = 1; q.push(i); }
    }
  }
  for (let h = 0; h < q.length; h++) {
    const i = q[h], x = i % W, y = (i / W) | 0, r = rank[i];
    const L = lakes[id[i]]; if (r > L.maxRank) L.maxRank = r;
    for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1])
      if (j >= 0 && id[j] === id[i] && !rank[j]) { rank[j] = Math.min(255, r + 1); q.push(j); }
  }
  if (old && oldId) for (const L of lakes) {                             // conservar el nivel de los lagos que ya estaban
    const o = old[oldId[L.tiles[0]]];
    if (o && !o.sea && !L.sea) { L.level = o.level; L.fish = Math.min(L.fishMax, o.fish ?? L.fishMax); }
  }
  // Orilla de cada lago: casillas de tierra pegadas al agua, desde donde se bebe.
  for (const L of lakes) {
    if (L.sea) continue;
    const seen = new Set();
    for (const i of L.tiles) {
      if (rank[i] !== 1) continue;
      const x = i % W, y = (i / W) | 0;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, y > 0 ? i - W : -1, y < H - 1 ? i + W : -1])
        if (j >= 0 && bio[j] >= FIRST_LAND) seen.add(j);
    }
    L.shore = [...seen];
  }
  grid.lakes = lakes; grid.lakeId = id; grid.lakeRank = rank; grid.lakesFor = map.version ?? 0;
  grid.lakeWet = new Uint8Array(N); grid.lakeFlooded = false;
  for (const L of lakes) refresh(grid, L, true);
}

// ¿Cuántos anillos desde la orilla quedan al descubierto? (0 = lleno). El lago se seca de afuera hacia adentro.
const exposed = L => L.level <= 0.5 ? 255 : Math.floor((1 - L.level / 100) * L.maxRank + 0.15);
function refresh(grid, L, force = false) {
  const ex = L.sea ? 0 : exposed(L);
  if (!force && ex === L.shown) return;
  L.shown = ex; grid.lakeVersion = (grid.lakeVersion ?? 0) + 1;
  for (const i of L.tiles) {
    const wet = L.sea || grid.lakeRank[i] > ex ? 1 : 0;
    if (wet && !grid.lakeWet[i] && !force) grid.lakeFlooded = true;     // subió el agua: puede haber alguien parado en el barro
    grid.lakeWet[i] = wet;
  }
}

export const lakeState = L => L.sea ? 'salada' : L.level <= 0.5 ? 'seco' : 'dulce';
export const lakeAt = (grid, i) => { const k = grid.lakeId?.[i] ?? -1; return k >= 0 ? grid.lakes[k] : null; };
// ¿Hay agua dulce pegada a esta casilla? Devuelve el lago.
export function drinkableNear(grid, x, y) {
  const { W, H } = grid.map;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    const nx = x + dx, ny = y + dy;
    if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
    const i = ny * W + nx, L = lakeAt(grid, i);
    if (L && !L.sea && grid.lakeWet[i]) return L;
  }
  return null;
}
// Lagos y estanques tienen vertientes: en verano bajan y se ve la orilla de barro, pero nunca se secan del todo
// (el anillo más hondo siempre tiene agua).
export const springMin = L => L.sea ? 0 : 2 + 16 / Math.max(1, L.maxRank);
// Beber un trago: baja el nivel según el tamaño del lago.
export function drink(grid, L, amount) {
  L.level = Math.max(springMin(L), L.level - amount / (L.size * UNITS_PER_TILE) * 100);
  refresh(grid, L);
}

// Tierra desde donde se llega caminando a agua dulce (los animales salvajes empiezan ahí, no en una isla sin agua).
export function wateredLand(grid) {
  if (!grid.lakes) initLakes(grid);
  const W = grid.w, H = grid.h, N = W * H, keep = grid.lakes.filter(L => !L.sea);
  const ok = new Uint8Array(N), q = [];
  for (const L of keep) for (const i of L.shore) if (!ok[i] && grid.passable(i % W, (i / W) | 0, false)) { ok[i] = 1; q.push(i); }
  for (let h = 0; h < q.length; h++) {                                  // todo lo que se une caminando con esas orillas
    const i = q[h], x = i % W, y = (i / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, j = ny * W + nx;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || ok[j] || !grid.passable(nx, ny, false)) continue;
      ok[j] = 1; q.push(j);
    }
  }
  return q.length ? ok : null;
}

// La orilla con agua más cercana (por distancia en línea recta). Devuelve [x, y] o null.
// Si el lago bajó, la orilla es el anillo de barro que quedó pegado al agua.
// avoid: { x, y } un lugar peligroso: no elige orilla a menos de 8 casillas de ahí.
export function nearestWater(grid, x, y, maxDist = 80, avoid = null) {
  let best = null, bd = maxDist * maxDist;
  const W = grid.map.W;
  for (const L of grid.lakes ?? []) {
    if (L.sea || L.level <= 0.5) continue;
    const ring = L.shown === 0 ? L.shore : L.tiles.filter(i => grid.lakeRank[i] === L.shown);
    for (const i of ring) {
      const sx = i % W, sy = (i / W) | 0, d = (sx - x) ** 2 + (sy - y) ** 2;
      if (avoid && (sx - avoid.x) ** 2 + (sy - avoid.y) ** 2 < 64) continue;
      if (d < bd && grid.passable(sx, sy, false) && drinkableNear(grid, sx, sy)) { bd = d; best = [sx, sy]; }   // que de verdad se pueda tomar ahí (un charco casi seco no)
    }
  }
  return best;
}

// Una vez por hora: evaporación según la estación, lluvia y nieve que llenan, deshielo al empezar la primavera.
export function lakeSystem(grid, tick) {
  if (!grid.lakes || grid.lakesFor !== (grid.map.version ?? 0)) initLakes(grid);
  if (tick % 100) return null;
  const s = seasonIndex(tick), melt = s === 0 && snowCover(tick) > 0 && snowCover(tick) < 1 ? MELT : 0;
  let news = null;
  for (const L of grid.lakes) {
    if (L.sea) continue;
    const before = L.level;
    let d = melt;
    if (grid.weather === 'rain') d += RAIN;
    else if (grid.weather === 'snow') d += SNOW;
    else d -= EVAP[s] * (1 + 4 / Math.sqrt(L.size));                    // los estanques chicos se secan antes
    L.level = Math.max(springMin(L), Math.min(100, L.level + d));
    refresh(grid, L);
    if (tick % TICKS_PER_DAY === 0) news = fishGrow(grid, L, tick) ?? news;
    if (L.size >= 12 && before > 0.5 && L.level <= 0.5) news = `Se secó el ${L.name}`;
    else if (L.size >= 12 && before <= 0.5 && L.level > 0.5) news = `Volvió el agua al ${L.name}`;
  }
  return news;
}

// Peces del lago: una población de verdad. Desovan una vez al año, en primavera (más alevines si hay lugar y renacuajos
// para comer); el resto del año mueren algunos de viejos o comidos, y en invierno, si el lago es bajito y se congela casi
// entero, muere una parte. Si el lago baja, entran menos. Con menos de 2 no hay cría: si se pescan todos, queda vacío.
export const fishCap = L => Math.round(L.fishMax * Math.min(1, L.level / 100 + 0.1));
function fishGrow(grid, L, tick) {
  const cap = fishCap(L), day = Math.floor(tick / TICKS_PER_DAY), s = seasonIndex(tick), sd = day % SEASON_DAYS;
  if (L.level <= 0.5) {                                                  // se secó del todo: mueren todos, y no vuelven
    const had = L.fish; L.fish = 0;
    return had >= 3 && L.size >= 12 ? `Se secó el ${L.name}: murieron todos sus peces` : null;
  }
  if (L.fish > cap) { L.fish = cap; return null; }                       // bajó el agua: se mueren los que no caben
  if (s === 3) L.fish *= L.level < 35 ? 0.9 : 0.985;                     // invierno: en los lagos bajos el hielo los asfixia
  else L.fish *= 0.99;                                                   // los viejos y enfermos
  if (s === 0 && sd === 1 && L.fish >= 2) {                              // el desove
    const tad = grid.critterState?.tad?.[L.id] ?? 0, food = 0.7 + 0.3 * Math.min(1, tad / Math.max(4, L.size * 0.2));
    const born = Math.round(L.fish * 1.2 * food * Math.max(0, 1 - L.fish / cap));
    L.fish = Math.min(cap, L.fish + born);
    if (born >= 3 && L.size >= 12) return `Los peces del ${L.name} desovaron: nacieron ${born} alevines`;
  }
  if (s === 1 && L.fish >= 2) L.fish = Math.min(cap, L.fish + 0.08 * L.fish * Math.max(0, 1 - L.fish / cap));   // los alevines del año crecen
  if (L.fish < 1) L.fish = 0;
  return null;
}

// Para guardar la partida: solo los niveles (los lagos se vuelven a armar con el mapa).
export const lakeLevels = grid => grid.lakes?.map(L => L.sea ? 0 : [+L.level.toFixed(2), L.fish]) ?? null;
export function restoreLevels(grid, levels) {
  if (!levels) return;
  initLakes(grid);
  grid.lakes.forEach((L, k) => {
    const v = levels[k]; if (v == null || L.sea) return;
    if (Array.isArray(v)) { L.level = v[0]; L.fish = Math.min(L.fishMax, v[1] ?? L.fishMax); } else L.level = v;   // partidas viejas: solo el nivel
    refresh(grid, L, true);
  });
}
