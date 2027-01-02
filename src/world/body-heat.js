// El calor y el frío de cada lugar, y lo que siente cada cuerpo. Lo pidió el dueño (v461): los animales sienten frío o calor según el bioma,
// salen a buscar comida a otros y vuelven al suyo, y todo eso sale de su mente. Son tres pasos:
// 1. El lugar: degreesAt da los grados de una casilla según su bioma, la hora, la lluvia, los días de calor y la sombra.
// 2. El cuerpo: o.cal (en la criatura, o en el Brain de los grandes) va de a poco hacia lo que ese lugar le hace a los de su especie, de -1
//    (helado) a 1 (ahogado de calor); 0 es estar a gusto. o.hab son los grados que se acostumbró: hasta 5, en varios días, y no más.
// 3. La mente: longing (acá abajo) dice cuántas ganas le dan de volver, y quien decide es habitat.js con su carácter y su hambre.
// De los de verdad: el alce gasta de más desde los 14 °C en verano y desde los -5 °C en invierno, y jadea desde los 20 y los 0; sale al claro a comer cuando
// refresca y vuelve a lo fresco cuando sube el calor, aunque ahí coma menos (Renecker y Hudson; McCann; Wattles y otros 2018). El perezoso
// casi no puede darse calor: su cuerpo sigue al aire (Cliffe y otros 2018). Los demás rangos los ajustamos nosotros para que cada uno esté bien en su bioma.
// Desde la v717 lo sienten todos, y cada cuerpo a su manera (ins, los grados de abrigo que lleva encima): la grasa y la lana abrigan, y en un día de
// calor pesan; la cría se enfría antes. Una oveja con toda la lana aguanta casi 30 grados más de frío que una recién esquilada (National Academies,
// «Effect of Environment on Nutrient Requirements»). Lo que hace cada uno para estar mejor (sombra, agua, sol, apiñarse) lo decide él: ai/comfort.js.
// Al que se queda sin reservas en un lugar que su cuerpo no aguanta, el frío lo hiela; al que además está seco, el calor lo voltea (harm).
// Los que no hacen calor propio pero viven en el agua o en lo húmedo (WATERY: ranas, peces, pulpos, cangrejos...) tienen el cuerpo como el agua o el aire.
// Los reptiles van aparte (cold-blood.js) y los insectos también (bug-cold.js).
import { burnFat, stores } from './reserves.js';
import { B, FIRST_LAND } from './biomes.js';
import { icyTile } from './ice-sea.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { hourOf } from '../core/calendar.js?v=949';
import { die } from './critter-mind.js';
import { lifeStage } from '../entities/spawn.js';

// ---- el lugar ----
// [grados de todo el día, cuánto sube a la tarde y baja a la madrugada]. El desierto, sin nubes ni plantas, es el que más cambia.
const CLIMATE = {
  deep: [14, 1], ocean: [16, 1], shallow: [18, 2], beach: [23, 4], savanna: [27, 6], meadow: [20, 5], forest: [17, 4], hills: [14, 5], mountain: [6, 5], snow: [-9, 4],
  cherry: [18, 4], desert: [30, 11], waste: [20, 6], jungle: [26, 3], frost: [-14, 4], icesea: [-4, 2], iceisle: [-18, 4],
};
export const meanOf = Object.fromEntries(Object.entries(CLIMATE).map(([k, v]) => [B[k], v[0]]));
// El aire no cambia de golpe en la raya entre dos biomas: cada casilla es el promedio de las 25 de alrededor. Se rehace si cambia el terreno.
function air(grid) {
  const { map } = grid, v = map.version ?? 0; if (grid._air?.v === v && grid._air.of === map.bio) return grid._air;
  const W = grid.w, H = grid.h, R = 2, N = W * H, out = [new Float32Array(N), new Float32Array(N)], tmp = new Float32Array(N), src = new Float32Array(N);
  for (let c = 0; c < 2; c++) {
    for (let i = 0; i < N; i++) { const p = map.painted?.[i], b = p === B.iceisle ? p : icyTile(map, i) ? B.icesea : map.bio[i]; src[i] = (CLIMATE_OF[b] ?? CLIMATE.meadow)[c]; }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0, n = 0; for (let d = -R; d <= R; d++) if (x + d >= 0 && x + d < W) { s += src[y * W + x + d]; n++; } tmp[y * W + x] = s / n; }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0, n = 0; for (let d = -R; d <= R; d++) if (y + d >= 0 && y + d < H) { s += tmp[(y + d) * W + x]; n++; } out[c][y * W + x] = s / n; }
  }
  Object.defineProperty(grid, '_air', { value: { v, of: map.bio, mean: out[0], swing: out[1] }, writable: true, configurable: true, enumerable: false });
  return grid._air;
}
const CLIMATE_OF = Object.fromEntries(Object.entries(CLIMATE).map(([k, v]) => [B[k], v]));
// Los grados de la casilla i, sin contar la sombra. Lo más caliente es a las 15 y lo más frío a las 3.
export function airAt(grid, i, hour) {
  const A = air(grid), sun = Math.cos((hour - 15) / 12 * Math.PI), rain = grid.weather === 'rain', hot = grid.hot || grid.sun;
  return A.mean[i] + A.swing[i] * sun * (rain ? 0.4 : 1) - (rain ? 3 : 0) + (hot && !rain && hour > 8 && hour < 20 ? (A.mean[i] < 0 ? 2 : 5) : 0);
}
// Con la sombra de un árbol o una mata, que de día refresca.
export function degreesAt(grid, x, y, hour) {
  const X = Math.floor(x), Y = Math.floor(y); if (!grid.inside(X, Y)) return 18;
  const i = Y * grid.w + X, t = airAt(grid, i, hour), shade = hour > 7 && hour < 19 && (grid.tree?.[i] || grid.tree?.[i + grid.w] || grid.bush?.[i]);
  return shade ? t - shadeCut(t) : t;
}

// Los grados del agua: cambia mucho menos que el aire. Un lago no pasa de 27 y el mar helado queda apenas bajo cero.
export function waterAt(grid, i, hour) {
  const A = air(grid), sun = Math.cos((hour - 15) / 12 * Math.PI);
  return clamp(A.mean[i] + A.swing[i] * 0.25 * sun + (grid.hot || grid.sun ? 1 : 0), grid.lakes?.[grid.lakeId?.[i]]?.sea ? -1.8 : 1, 27);
}
const shadeCut = t => Math.max(0, Math.min(5, (t - 10) * 0.25));

// ---- el cuerpo ----
// Entre qué grados está a gusto cada especie. Una especie nueva de sangre caliente va acá.
const EASE = {
  lion: [9, 37], coloso: [2, 36], bigfoot: [-25, 27], gorilla: [10, 34], moose: [-40, 8], unicorn: [-15, 33], wolf: [-35, 25], fox: [-30, 28], rabbit: [-25, 30], bear: [-20, 25], deer: [-15, 27], mouse: [2, 34], cow: [-5, 31], sheep: [-12, 27], goat: [-10, 30], chicken: [6, 33],
  pig: [3, 30], boar: [-5, 30], cerdoli: [-2, 30], otter: [-5, 31], aardvark: [9, 34], meerkat: [10, 38], ratel: [5, 38], elephant: [10, 35],
  monkey: [12, 33], jaguar: [10, 33], sloth: [19, 33], parrot: [13, 34], toucan: [13, 34], anteater: [11, 34], fairy: [-22, 40], squirrel: [-32, 31], hedgehog: [10, 36], mole: [-16, 26], owl: [-10, 32], eagle: [-15, 32], heron: [2, 34],
  vulture: [0, 42], swallow: [4, 37], bat: [3, 36], duck: [-12, 32], penguin: [-40, 20], seal: [-40, 21], leopard: [-45, 20], polar: [-45, 14], seaotter: [-15, 26], whale: [-5, 28], orca: [-5, 27], dog: [-12, 31], cat: [0, 37],
  engendro: [-14, 34], encono: [-14, 34], raigon: [-4, 38], amasijo: [2, 32], socavon: [-14, 34], lobizon: [-30, 31], camazotz: [2, 37], dragon: [-60, 90],
  frog: [4, 31], tadpole: [3, 30], axolotl: [2, 25], pfish: [-3, 29], shark: [7, 30], octopus: [6, 28], crab: [2, 37], scorpion: [8, 46], urchin: [-3, 28], clam: [-3, 28],
};
// Los que no hacen calor propio: el cuerpo les queda como el agua o el aire de donde están.
const WATERY = new Set(['frog', 'tadpole', 'axolotl', 'pfish', 'shark', 'octopus', 'crab', 'scorpion', 'urchin', 'clam', 'kraken', 'krill', 'coral']);
const SWIMS = new Set(['otter', 'seaotter', 'duck', 'penguin', 'seal', 'leopard', 'polar', 'whale', 'orca']);   // hechos para el agua: mojarse no les saca calor
// Los grados que tiene por dentro cuando está bien (el ganado, el perro, el gato, el conejo y la gallina, del manual Merck de veterinaria; los demás, aproximados).
const INNER = { cow: 38.5, sheep: 39.1, goat: 39.1, pig: 39.2, boar: 39, cerdoli: 39.1, chicken: 41.8, rabbit: 39.4, dog: 38.4, cat: 38.6, bear: 37.5, elephant: 36.2, mouse: 37, gorilla: 36.8, coloso: 36.8, monkey: 37.5, sloth: 33, anteater: 33, aardvark: 35, fairy: 37, squirrel: 38.5, hedgehog: 35,
  otter: 38, seal: 37, leopard: 37, polar: 37, whale: 36.5, orca: 37, bat: 36.5, owl: 40, eagle: 41, vulture: 39.5, heron: 40.5, swallow: 41, duck: 41.5, parrot: 41, toucan: 40.5, dragon: 60, engendro: 37, encono: 37, raigon: 31, amasijo: 29, bigfoot: 37 };
const SPAN = 14, USED = 5, SNOWY = 8;                                    // a cuántos grados de más está del todo mal; cuánto se acostumbra; cuánto corre el rango del que se crió en la nieve
const SNOW_BORN = new Set(['wolf', 'fox', 'rabbit']);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r3 = v => Math.round(v * 1000) / 1000;
export const feelsHeat = id => id in EASE;                                // los que tienen o.cal
export const warmBlooded = id => id in EASE && !WATERY.has(id);
export function easeOf(id, o = null) {
  const E = EASE[id]; if (!E) return null;
  const k = (o?.hab ?? 0) - (o?.likes === B.frost && SNOW_BORN.has(id) ? SNOWY : 0);
  const ins = o?.ins ?? 0;                                                // lo que lleva encima: abriga del todo y, con calor, pesa algo menos de la mitad
  return [E[0] + k - ins, E[1] + k - ins * 0.4];
}
// Lo que le harían esos grados: 0 a gusto, hacia -1 frío, hacia 1 calor.
export function strainOf(id, deg, o = null) {
  const E = easeOf(id, o); if (!E) return 0;
  return deg > E[1] ? Math.min(1, (deg - E[1]) / SPAN) : deg < E[0] ? Math.max(-1, (deg - E[0]) / SPAN) : 0;
}
// Cuánto peor la pasaría su cuerpo viviendo en (tx, ty) que en la casilla donde está. Lo suma dislike (habitat.js) al elegir adónde ir.
export function worseThere(grid, id, i, j, likes) {
  if (!EASE[id] || i < 0 || j < 0) return 0;
  const A = air(grid), o = { likes };
  return Math.max(0, Math.abs(strainOf(id, A.mean[j], o)) - Math.abs(strainOf(id, A.mean[i], o)));
}
// ¿Su cuerpo se puede adaptar a vivir en ese bioma? El que no, aunque ahí coma bien, no se queda.
export const suits = (id, bio, o = null) => !EASE[id] || Math.abs(strainOf(id, meanOf[bio] ?? 18, o)) < 0.08;
export const feltOf = o => o?.cal ?? 0;

const EVERY = 40;
// El abrigo de su cuerpo, en grados: la grasa, la lana y la edad (a la cría le falta).
const insOf = (fat, wool, young) => Math.round(((fat == null ? 0 : (fat - 0.35) * 8) + (wool == null ? 0 : (Math.min(1, wool) - 0.5) * 16) - (young ? 4 : 0)) * 10) / 10;
// Lo que le cambia lo que está haciendo (ai/comfort.js): apiñarse, echarse al sol, la sombra, el agua, el barro. deg: los grados de afuera.
function busyDeg(b, deg, E, tick) {
  const j = b.job, ty = j?.type;
  if (ty === 'GetWarm' && j.on || ty === 'Sleep' && j.huddle && b.asleep) return deg < E[0] ? Math.min(E[0], deg + (ty === 'Sleep' || j.how === 'huddle' ? 7 : j.how === 'sun' ? 6 : 3)) : deg;
  if (deg > E[0] + 4) {
    if (ty === 'CoolOff' && j.on) return j.how === 'water' ? deg - 7 : deg - shadeCut(deg) - 1;
    if (ty === 'TrunkBath' || (b.mudUntil ?? 0) > tick) return deg - 6;
    if ((b.soak ?? 0) > tick) return deg - 4;                             // todavía mojado: al secarse, refresca
  }
  return deg;
}
const HARSH = 0.78;
function feelStep(grid, id, o, x, y, hour, tau, den, big, tick, wet, body) {
  const X = Math.floor(x), Y = Math.floor(y), inside = grid.inside(X, Y), E = easeOf(id, o);
  let deg = wet && inside ? waterAt(grid, Y * grid.w + X, hour) : degreesAt(grid, x, y, hour);
  if (den) deg = clamp(deg, 12, 24) * 0.7 + deg * 0.3;                   // bajo tierra casi no se nota el tiempo de afuera
  else if (wet) { if (deg < 20 && !WATERY.has(id) && !SWIMS.has(id)) deg -= 5; }   // el agua se lleva el calor mucho más rápido que el aire
  else if (big) { deg = busyDeg(o, deg, E, tick); if (body.run) deg += 3; }
  else if (o.cozy?.on) deg = o.cozy.how === 'sun' ? Math.min(E[0], deg + 6) : o.cozy.how === 'water' ? deg - 7 : deg - shadeCut(deg) - 1;
  const ins = body.ins || undefined; if (o.ins !== ins) o.ins = ins;
  o.cal = r3((o.cal ?? 0) + (strainOf(id, deg, o) - (o.cal ?? 0)) * Math.min(1, EVERY / tau));
  if (Math.abs(o.cal) < 0.004) o.cal = 0;
  const B0 = EASE[id], want = deg > B0[1] ? Math.min(USED, deg - B0[1]) : deg < B0[0] ? Math.max(-USED, deg - B0[0]) : 0;   // se acostumbra de a poco, o se desacostumbra
  const hab = (o.hab ?? 0) + (want - (o.hab ?? 0)) * EVERY / (5 * TICKS_PER_DAY);
  o.hab = Math.abs(hab) < 1e-4 ? 0 : Math.round(hab * 1e4) / 1e4;
  if (WATERY.has(id)) return 0;
  const hot = Math.max(0, o.cal) * EVERY / TICKS_PER_DAY;
  if (big) {                                                             // con calor transpira y jadea: más sed y más cansancio. El frío le gasta la grasa (animal-life.js)
    if (hot) { big.thirst = Math.max(0, (big.thirst ?? 1) - hot * 0.25); big.energy = Math.max(0, big.energy - hot * 0.25); }
  } else {
    if (hot && o.vw != null) o.vw = Math.max(0, o.vw - hot * 0.25);
    if (o.cal < -0.1 && o.vf != null) o.vf = Math.max(0, o.vf - burnFat(o, -o.cal * EVERY / TICKS_PER_DAY * 0.3));   // tiritar gasta: primero la grasa; sin grasa, le da más hambre
  }
  // Mientras tiene reservas, aguanta. Sin nada que quemar se hiela; seco, no puede ni jadear. En un día y medio, más o menos.
  const spent = big ? (big.fat ?? 0) < 0.05 && big.hunger < 0.5 : (o.vf ?? 1) < 0.35 && !(stores(id) && (o.fat ?? 0) > 0.05), parched = (big ? big.thirst ?? 1 : o.vw ?? 1) < 0.25;
  return o.cal < -HARSH && spent ? -1 : o.cal > HARSH && parched ? 1 : 0;
}
const HARM = EVERY / (1.5 * TICKS_PER_DAY), count = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; };
const AT_HOME = new Set(['under', 'den', 'sleep', 'home', 'nest', 'pup', 'hole']), DIGS = new Set(['mole', 'hedgehog', 'scorpion', 'bat', 'crab']);
// sizeOf(id): la vida que tiene su especie; cuanto más grande el cuerpo, más tarda en calentarse y en enfriarse.
export function bodyHeatSystem(w, grid, tick, sizeOf) {
  if (tick % EVERY !== 7) return;
  const hour = hourOf(tick), body = { ins: 0, run: false };
  for (const e of w.query('Species', 'Brain', 'Needs', 'Position')) {
    const id = w.get(e, 'Species').id; if (!EASE[id] || w.has(e, 'Carcass')) continue;
    const b = w.get(e, 'Brain'), p = w.get(e, 'Position'), n = w.get(e, 'Needs'), m = w.get(e, 'Mover'), ls = w.get(e, 'Livestock');
    if (b.mad?.z) { b.cal = 0; continue; }                               // un zombie no siente nada
    body.ins = insOf(n.fat ?? 0.35, id === 'sheep' ? ls?.wool ?? 0.5 : null, lifeStage(w, e) === 'young'); body.run = !!m?.run && m.path.length > 0;
    const hurt = feelStep(grid, id, b, p.x, p.y, hour, 160 + 1.5 * (sizeOf(id) ?? 40), b.inDen || b.inside || ls?.penned, n, tick, !!m?.swim, body);
    if (!hurt) continue;
    const h = w.get(e, 'Health'); if (!h || h.hp <= 0) continue;
    h.hp -= h.max * HARM; h.cause = hurt < 0 ? 'frío' : 'calor';
    if (h.hp <= 0) count(grid, `${hurt < 0 ? 'helado' : 'golpeDeCalor'}_${id}`);
  }
  body.run = false;
  for (const o of grid.critters ?? []) {
    if (!EASE[o.k] || o.gone || o.away || o.aloft || o.egg) continue;
    if (o.mad?.z) { o.cal = 0; continue; }
    const wet = inWater(grid, o);
    body.ins = o.young && !WATERY.has(o.k) ? insOf(null, null, true) : 0;
    const hurt = feelStep(grid, o.k, o, o.x, o.y, hour, 220, DIGS.has(o.k) && AT_HOME.has(o.s), null, tick, wet, body);
    if (!hurt || o.vh == null) continue;
    o.vh = Math.max(0, o.vh - HARM - 0.008);                              // (lo que la salud sube sola en ese rato, más el daño)
    if (o.vh <= 0) { count(grid, `${hurt < 0 ? 'helado' : 'golpeDeCalor'}_${o.k}`); die(o, hurt < 0 ? 'frío' : 'calor'); }
  }
}

// ---- la mente ----
// Las ganas de volver que junta por día el que está lejos de su bioma: extraña, el cuerpo la pasa mal y, si ya comió, no tiene a qué quedarse.
// Con hambre primero come. El curioso tarda más en extrañar.
export function longing(o, m, food) {
  const body = o.cal != null ? Math.abs(o.cal) : o.warm != null ? Math.max(0, 1 - o.warm / 0.35) : 0;
  const full = food > 0.8 ? 1.8 : food > 0.65 ? 0.8 : 0;
  return (0.7 + 5 * body + full) / (0.7 + 0.6 * (m?.curious ?? 0.5)) * (food < 0.4 ? 0.3 : 1);
}
// Ya decidió volver: cuánto le tira el camino contra las demás ganas del momento.
export const pullHome = o => Math.min(1, 0.55 + 0.6 * Math.abs(feltOf(o)));

// ---- en palabras ----
// El cuadro «Calor» de la ficha, igual para todos: cuántos grados tiene su cuerpo y qué le parecen. La barra: la mitad es estar a gusto, vacía es helarse y llena, ahogarse de calor.
export const TILE_COLD = '#7ab0ff', TILE_OK = '#8fd45f', TILE_HOT = '#f28a5a';
// Los insectos, el krill y los corales: su cuerpo está como el lugar. numb: entumecido (bug-cold.js).
const inWater = (grid, o) => { const i = Math.floor(o.y) * grid.w + Math.floor(o.x); return !!grid.lakeWet?.[i] && !((o.z ?? 0) > 0.2); };
export function placeDeg(grid, o, hour) { const x = Math.floor(o.x), y = Math.floor(o.y); return !grid.inside(x, y) ? 18 : inWater(grid, o) ? waterAt(grid, y * grid.w + x, hour) : degreesAt(grid, o.x, o.y, hour); }
export function heatCell(grid, id, o, at, hour, ga) {
  const c = feltOf(o), E = easeOf(id, o), out = placeDeg(grid, { x: at.x, y: at.y, z: o.z, k: id }, hour), own = !WATERY.has(id), body = own && E ? (INNER[id] ?? 38) + (c < 0 ? c * 8 : c * 3.5) : out;
  const word = c > 0.6 ? 'Mucho calor' : c > 0.1 ? 'Con calor' : c < -0.6 ? ga('Helado', 'Helada') : c < -0.1 ? 'Con frío' : 'A gusto', w = Math.abs(c) > 0.2;
  return { k: 'warm', icon: 'warm', label: 'Calor', v: 0.5 + clamp(c, -1, 1) / 2, color: c > 0.1 ? TILE_HOT : c < -0.1 ? TILE_COLD : TILE_OK, num: deg(body), word, warn: w,
    means: `${own ? `el calor de su cuerpo. Lo hace ${ga('él mismo', 'ella misma')} y normal son ${deg(INNER[id] ?? 38)}.` : 'el calor de su cuerpo. No lo hace por su cuenta: queda como el agua o el aire.'} Acá hay ${deg(out)}${E ? `; está a gusto entre ${deg(E[0])} y ${deg(E[1])}` : ''}.${insText(id, o)}` };
}
const insText = (id, o) => { const k = o?.ins ?? 0; return k > 1.5 ? (id === 'sheep' ? ' La lana y la grasa le dan más abrigo.' : ' La grasa que juntó le da más abrigo.') : k < -1.5 ? (id === 'sheep' ? ' Con poca lana se enfría antes.' : ' Con tan poco abrigo se enfría antes.') : ''; };
const b6 = o => !['krill', 'coral', 'turtle', 'maggot'].includes(o.k);
export function bugCell(grid, o, hour, ga, numb = 0.25) {
  const t = placeDeg(grid, o, hour), c = o.cold ?? 0, cold = c >= numb ? 1 : c > 0.01 ? 0.6 : 0, hot = !cold && t > 38;
  return { k: 'warm', icon: 'warm', label: 'Calor', v: cold ? 0.4 - 0.4 * Math.min(1, c / numb) : clamp((t + 5) / 45, 0.42, 1), color: cold ? TILE_COLD : hot ? TILE_HOT : TILE_OK, num: deg(t), word: cold === 1 ? ga('Entumecido', 'Entumecida') : cold ? 'Con frío' : hot ? 'Con calor' : 'A gusto', warn: !!cold,
    means: `el calor de su cuerpo. No lo hace por su cuenta: queda como ${inWater(grid, o) ? 'el agua' : 'el lugar'} donde está.${b6(o) ? ' En la nieve se entumece y, si no sale, se muere.' : ''}` };
}
export const heatTagOf = o => { const c = feltOf(o); return c > 0.6 ? ['Con mucho calor', 'red'] : c > 0.25 ? ['Con calor', 'gold'] : c < -0.6 ? ['Con mucho frío', 'blue'] : c < -0.25 ? ['Con frío', 'blue'] : null; };
function deg(v) { return `${v < 0 ? '−' : ''}${Math.abs(Math.round(v))}°`; }
export const degText = deg;
export function easeText(grid, id, o, x, y, hour) {
  const E = easeOf(id, o); if (!E) return '';
  const t = degreesAt(grid, x, y, hour), c = feltOf(o), k = o?.hab ?? 0;
  return `entre ${deg(E[0])} y ${deg(E[1])}. Acá hay ${deg(t)}${c > 0.25 ? ' y tiene calor' : c < -0.25 ? ' y tiene frío' : ''}${Math.abs(k) >= 1 ? `. Ya se acostumbró un poco ${k > 0 ? 'al calor' : 'al frío'}` : ''}`;
}
// Lo que piensa el que salió de su bioma y todavía no emprendió la vuelta. r: qué le resulta ese lugar (rate, en habitat.js); job: qué hace.
const EATS = new Set(['Graze', 'EatBerries', 'Twigs', 'WaterPlants', 'Browse', 'EatBranch', 'Root', 'Hunt', 'Drink']);
export function awayThought(o, r, job, food) {
  const c = feltOf(o); if (r !== 'far') return '';
  const how = c > 0.25 ? 'Acá hace mucho calor para mí' : c < -0.25 ? 'Acá paso frío' : 'Este no es mi lugar';
  if (EATS.has(job)) return `${how}, pero hay ${job === 'Drink' ? 'agua. Tomo' : 'comida. Como'} y me vuelvo.`;
  if ((o.astray ?? 0) > 0.6 && (job === 'Wander' || job === 'Loaf')) return food < 0.4 ? `${how}. Apenas coma algo me vuelvo.` : `${how}. Ya tengo ganas de volver.`;
  return '';
}
