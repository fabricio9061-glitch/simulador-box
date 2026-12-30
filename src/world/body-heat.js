// El calor y el frío de cada lugar, y lo que siente cada cuerpo. Lo pidió el dueño (v461): los animales sienten frío o calor según el bioma,
// salen a buscar comida a otros y vuelven al suyo, y todo eso sale de su mente. Son tres pasos:
// 1. El lugar: degreesAt da los grados de una casilla según su bioma, la hora, la lluvia, los días de calor y la sombra.
// 2. El cuerpo: o.cal (en la criatura, o en el Brain de los grandes) va de a poco hacia lo que ese lugar le hace a los de su especie, de -1
//    (helado) a 1 (ahogado de calor); 0 es estar a gusto. o.hab son los grados que se acostumbró: hasta 5, en varios días, y no más.
// 3. La mente: longing (acá abajo) dice cuántas ganas le dan de volver, y quien decide es habitat.js con su carácter y su hambre.
// De los de verdad: el alce gasta de más desde los 14 °C en verano y desde los -5 °C en invierno, y jadea desde los 20 y los 0; sale al claro a comer cuando
// refresca y vuelve a lo fresco cuando sube el calor, aunque ahí coma menos (Renecker y Hudson; McCann; Wattles y otros 2018). El perezoso
// casi no puede darse calor: su cuerpo sigue al aire (Cliffe y otros 2018). Los demás rangos los ajustamos nosotros para que cada uno esté bien en su bioma.
// Los reptiles van aparte (cold-blood.js) y los insectos también (bug-cold.js).
import { B, FIRST_LAND } from './biomes.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { hourOf } from '../core/calendar.js?v=652';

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
    for (let i = 0; i < N; i++) { const p = map.painted?.[i], b = p === B.iceisle || (p === B.icesea && map.bio[i] < FIRST_LAND) ? p : map.bio[i]; src[i] = (CLIMATE_OF[b] ?? CLIMATE.meadow)[c]; }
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
  return shade ? t - Math.max(0, Math.min(5, (t - 10) * 0.25)) : t;
}

// ---- el cuerpo ----
// Entre qué grados está a gusto cada especie. Una especie nueva de sangre caliente va acá.
const EASE = {
  lion: [9, 37], coloso: [2, 36], bigfoot: [-25, 27], gorilla: [10, 34], moose: [-40, 8], wolf: [-35, 25], fox: [-30, 28], rabbit: [-25, 30], bear: [-20, 25], deer: [-15, 27], mouse: [2, 34], cow: [-5, 31], sheep: [-12, 27], goat: [-10, 30], chicken: [6, 33],
  pig: [3, 30], boar: [-5, 30], cerdoli: [-2, 30], otter: [-5, 31], aardvark: [9, 34], meerkat: [10, 38], ratel: [5, 38], elephant: [10, 35],
  monkey: [12, 33], jaguar: [10, 33], sloth: [19, 33], parrot: [13, 34], toucan: [13, 34], anteater: [11, 34], hedgehog: [10, 36], mole: [-16, 26], owl: [-10, 32], eagle: [-15, 32], heron: [2, 34],
};
const SPAN = 14, USED = 5, SNOWY = 8;                                    // a cuántos grados de más está del todo mal; cuánto se acostumbra; cuánto corre el rango del que se crió en la nieve
const SNOW_BORN = new Set(['wolf', 'fox', 'rabbit']);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r3 = v => Math.round(v * 1000) / 1000;
export const warmBlooded = id => id in EASE;
export function easeOf(id, o = null) {
  const E = EASE[id]; if (!E) return null;
  const k = (o?.hab ?? 0) - (o?.likes === B.frost && SNOW_BORN.has(id) ? SNOWY : 0);
  return [E[0] + k, E[1] + k];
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
function feelStep(grid, id, o, x, y, hour, tau, den, big) {
  const out = degreesAt(grid, x, y, hour), deg = den ? clamp(out, 12, 24) * 0.7 + out * 0.3 : out;   // bajo tierra casi no se nota el tiempo de afuera
  o.cal = r3((o.cal ?? 0) + (strainOf(id, deg, o) - (o.cal ?? 0)) * Math.min(1, EVERY / tau));
  if (Math.abs(o.cal) < 0.004) o.cal = 0;
  const E = EASE[id], want = deg > E[1] ? Math.min(USED, deg - E[1]) : deg < E[0] ? Math.max(-USED, deg - E[0]) : 0;   // se acostumbra de a poco, o se desacostumbra
  o.hab = Math.abs((o.hab ?? 0) + (want - (o.hab ?? 0)) * EVERY / (5 * TICKS_PER_DAY)) < 1e-4 ? 0 : Math.round(((o.hab ?? 0) + (want - (o.hab ?? 0)) * EVERY / (5 * TICKS_PER_DAY)) * 1e4) / 1e4;
  if (big) {                                                             // con calor transpira y jadea: más sed y más cansancio. El frío le gasta la grasa (animal-life.js)
    const hot = Math.max(0, o.cal) * EVERY / TICKS_PER_DAY; if (!hot) return;
    big.thirst = Math.max(0, (big.thirst ?? 1) - hot * 0.25); big.energy = Math.max(0, big.energy - hot * 0.25);
  } else if (o.cal > 0 && o.vw != null) o.vw = Math.max(0, o.vw - o.cal * EVERY / TICKS_PER_DAY * 0.25);
}
// sizeOf(id): la vida que tiene su especie; cuanto más grande el cuerpo, más tarda en calentarse y en enfriarse.
export function bodyHeatSystem(w, grid, tick, sizeOf) {
  if (tick % EVERY !== 7) return;
  const hour = hourOf(tick);
  for (const e of w.query('Species', 'Brain', 'Needs', 'Position')) {
    const id = w.get(e, 'Species').id; if (!EASE[id] || w.has(e, 'Carcass')) continue;
    const b = w.get(e, 'Brain'), p = w.get(e, 'Position');
    feelStep(grid, id, b, p.x, p.y, hour, 160 + 1.5 * (sizeOf(id) ?? 40), b.inDen || b.inside || w.get(e, 'Livestock')?.penned, w.get(e, 'Needs'));
  }
  for (const o of grid.critters ?? []) if (EASE[o.k] && !o.gone && !o.away) feelStep(grid, o.k, o, o.x, o.y, hour, 220, ['under', 'den', 'sleep', 'home', 'nest'].includes(o.s) && (o.k === 'mole' || o.k === 'hedgehog'), null);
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
export const heatTagOf = o => { const c = feltOf(o); return c > 0.6 ? ['Con mucho calor', 'red'] : c > 0.25 ? ['Con calor', 'gold'] : c < -0.6 ? ['Con mucho frío', 'blue'] : c < -0.25 ? ['Con frío', 'blue'] : null; };
const deg = v => `${v < 0 ? '−' : ''}${Math.abs(Math.round(v))}°`;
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
