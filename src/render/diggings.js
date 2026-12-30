// Lo que los animales y la gente le hacen al suelo: hormigueros, madrigueras, oseras, pozos con huevos, nidos de pasto y caminos.
// No son dibujos apoyados encima. Cada uno dice, punto por punto, cuánto levanta el terreno y qué queda a la vista (tierra, hueco,
// paja...), y lo pinta ground.js con los mismos tonos, el mismo grano y la misma luz que el resto del suelo. Por eso el lomo de una
// osera es el pasto de ahí que se levanta, y en la tierra nevada lo tapa la misma nieve.
// Un hueco nuevo en el suelo se agrega en gather(): una clave, una firma (si cambia, se repinta) y su forma.
import { PRINTS as STEPS_LAST } from '../data/bigfoot.js?v=695';
import { hash } from '../core/rng.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { onRock } from '../world/ground.js';
import { burrowLook } from '../world/warren.js';
import { FALL_DAYS } from '../world/crab-hole.js';
import { TILE } from './terrain-render.js?v=695';
import { vnoise, lerpArr } from './noise.js';
import { bedOf, fullness, lineOf, seedOf } from '../world/brook.js';
import { ORE, ORE_HITS } from '../world/ores.js';
import { isTermite } from '../world/savanna.js';
import { craterAge } from '../world/bombs.js?v=695';
import { crackAge, canCrack } from '../world/quake.js?v=695';

const G = 8;                                               // puntos por casilla (GX de ground.js)
export const M = { NONE: 0, EARTH: 1, WET: 2, HOLE: 3, STRAW: 4, ROOT: 5, BONE: 6, DIRT: 7, TRAIL: 8, STONE: 9, PEBBLE: 10, TURF: 11,
  RUST: 12, QUARTZ: 13, GOLD: 14, GLASS: 15, COAL: 16,      // de RUST a COAL: minerales
  BROOK: 17 };                                            // agua que corre por el pasto
export const UP = 32;                                     // se suma al material de lo que está levantado: el pasto de alrededor no le cuelga encima
// Lo que contesta cada forma en un punto: m, el material; t, el tono (2,5 es el del medio); lift, cuánta luz gana o pierde el suelo de
// siempre porque ahí se levanta; body, si es parte de la cosa (para el borde amarillo).
const out = { m: 0, t: 0, lift: 0, body: false };
const say = (m, t, body = true) => { out.m = m; out.t = t; out.body = body; };

// ---- las formas ----
// Una boca cavada: el lomo que se levanta atrás, la tierra cortada alrededor del hueco y el abanico de lo que sacaron.
// cx, foot: el umbral. rx, ry: el lomo. hw, hh: la boca. fx, fy: el abanico. turf: cuánto del lomo tiene pasto (0 a 1).
function den(o) {
  const { cx, foot, rx, ry, hw, hh, fx, fy, turf = 0, side = 0, sd } = o, dirt = o.fresh ? M.WET : M.EARTH;
  return (X, Y, white) => {
    const u = X + 0.5 - cx, v = foot - Y - 0.5, n1 = vnoise(X / 3, Y / 2.4, sd) - 0.5, n2 = vnoise(X / 1.7, Y / 1.5, sd + 1) - 0.5, h = hash(X, Y, sd + 2) - 0.5;
    const b = rx ? (u / rx) ** 2 + (v / ry) ** 2 + n1 * 0.32 : 9;
    if (v > 0 && hh) {
      const m = Math.abs(u / hw) ** 2.4 + (v / hh) ** 2 + n1 * 0.25;
      {
        const lip = hh + 0.6 - v;                                    // raíces que cuelgan del borde de arriba
        if (o.roots && m < 1.6 && lip > -1 && hash(X, 3, sd + 3) < 0.26 && lip < 1 + hash(X, 4, sd + 3) * hh * 0.55) return say(M.ROOT, lip < 1 ? 1 : 0);
        if (m < 1) return o.straw && v < 1.5 ? say(M.STRAW, 2.5 + h * 3) : say(M.HOLE, v < 1 ? 2 : m > 0.66 ? 1 : 0);
        if (m < 1.9 + n2 * 1.1 && (b < 1 || v < hh * 0.6)) return say(dirt | UP, 2.3 + u / hw * 0.6 + n2 * 1.8 - (v > hh ? 0.6 : 0));   // la tierra cortada: el costado derecho mira a la luz
      }
    }
    const fu = u - side, f = fx ? (fu / fx) ** 2 + ((v + fy * 0.45) / fy) ** 2 + n1 * 0.7 : 9;
    if (f < 1) {
      if (o.claws && (Math.floor(X + v * 0.4 + 60) % 3 === 0) && Math.abs(fu) < fx * 0.6) return say(M.HOLE, 2);
      if (o.fed && hash(X, Y, sd + 5) < 0.09) return say(M.BONE, 1);                                                    // lo que quedó de las comidas
      return say(dirt, 3 - fu / fx * 0.5 + n2 * 1.7 + h * 0.6 - (v < -fy * 1.05 ? 0.8 : 0));
    }
    if (b < 1 && v > 0) {
      const L = -u / rx * 1.15 + (v / ry - 0.5) * 0.9 + (b > 0.7 ? (u < rx * 0.25 ? 0.55 : -0.75) : 0);
      if (turf && vnoise(X / 3.4, Y / 2.6, sd + 4) < turf) return say(M.TURF, 4 + L * 2.2 + (vnoise(X / 2.2, Y / 3, sd + 7) - 0.5) * 1.8);
      return say(dirt | UP, 2.7 + L * 1.5 + n2 * 1.4 + h * 0.5);
    }
    if (f < 1.9 && h + 0.5 < (1.9 - f) * (o.broken ? 0.55 : 0.32)) return say(dirt, 2.3 + h * 3, false);                    // terrones sueltos en el pasto
    if (rx && u > 0 && v > -1 && ((u - 2) / rx) ** 2 + (v / ry) ** 2 < 1) { out.m = 0; out.lift = -2; out.body = false; }  // la sombra hacia el este
  };
}
// De donde sacaron barro: un hoyo playo y desparejo, mojado en el fondo, con el borde de este lado a la luz y unos terrones alrededor.
function clayPit({ cx, foot, rx, ry, sd }) {
  return (X, Y) => {
    const u = (X + 0.5 - cx) / rx, v = (Y + 0.5 - foot) / ry, n = vnoise(X / 1.8, Y / 1.6, sd) - 0.5, m = u * u + v * v + n * 0.3, h = hash(X, Y, sd + 2) - 0.5;
    if (m < 0.45) return say(v < -0.1 ? M.HOLE : M.WET, v < -0.1 ? 1 : 0.8 + v + h * 0.6);
    if (m < 1) return say(M.WET, 2.9 + v * 1.2 - u * 0.3 + h * 0.8);
    if (m < 2.4 && h > 0.5 - (2.4 - m) * 0.16) return say(M.WET, 3.2 + h, false);
  };
}
// Hormiguero: un bultito de granos de la misma tierra, no más alto que el pasto, con el agujero arriba. Alrededor quedan los granos que
// van sacando, cada vez más ralos entre el pasto, y unas sendas finas por donde van y vienen. Nada tiene borde: se pierde en el suelo.
function anthill({ cx, foot, sd }) {
  const turn = hash(9, 1, sd) * 6, wide = 3.3 + hash(5, 1, sd) * 0.7;
  const paths = [0, 1, 2].map(k => { const a = turn + (k + hash(k, 1, sd) * 0.8) * 2.09; return [Math.cos(a), Math.sin(a) * 0.62, 5 + hash(k, 2, sd) * 4, k]; });
  return (X, Y) => {
    const u = X + 0.5 - cx, v = foot - Y - 0.5, n1 = vnoise(X / 1.8, Y / 1.6, sd) - 0.5, h = hash(X, Y, sd + 2) - 0.5;
    const half = wide * Math.sqrt(Math.max(0, 1 - v / 4.2)) + n1 * 0.7;                                                   // ancho del bultito a esta altura
    if (v > 0 && v < 4 && Math.abs(u) < half) {
      if (Math.abs(u) < 0.5 && v > 2 && v < 3) return say(M.HOLE, 1);                                                      // la entrada
      return say(M.EARTH | UP, 2.5 - u / wide * 1.7 + (v > 3 ? 0.9 : v < 1 ? -0.5 : 0) + h * 0.9);
    }
    const far = Math.hypot(u / 6, (v - 0.9) / 3.6) + n1 * 0.35;                                                         // los granos sueltos
    if (far < 1 && h + 0.5 < (1 - far) * 1.1) return say(M.EARTH, 2.5 + h * 1.6, false);
    for (const [px, py, len, k] of paths) {
      const w = v - 1, d = u * px + w * py, s = Math.abs(u * py - w * px + (vnoise(d / 3, k, sd + 6) - 0.5) * 2);
      if (d > 2.5 && d < len && s < 0.55 && h + 0.5 < 1.1 - d / len) return say(M.TRAIL, 2.6 + h * 2, false);
    }
  };
}
// El suelo de un termitero: la falda de tierra que la lluvia fue bajando de la torre. Se levanta apenas, se abre en terrones y se pierde
// entre el pasto igual que el hormiguero, con las sendas por donde salen a buscar paja. La torre (termites.js) se apoya acá y se deshace en ella.
function termitary({ cx, foot, sd, k }) {
  const turn = hash(9, 1, sd) * 6;
  const paths = [0, 1, 2, 3].map(q => { const a = turn + (q + hash(q, 1, sd) * 0.8) * 1.57; return [Math.cos(a), Math.sin(a) * 0.62, 11 + hash(q, 2, sd) * 6, q]; });
  return (X, Y) => {
    const u = (X + 0.5 - cx) / k, v = (foot - Y - 0.5) / k, n1 = vnoise(X / 2.6, Y / 2.1, sd) - 0.5, h = hash(X, Y, sd + 2) - 0.5;
    const shade = ((u - 4.5) / 7.5) ** 2 + ((v - 1.2) / 2.2) ** 2 + n1 * 0.4 < 1;                                         // la sombra de la torre, hacia el este
    const far = Math.hypot(u / 8.4, (v - 0.8) / 3.7) + n1 * 0.5;
    if (far < 0.8 || (far < 1.1 && h + 0.5 < (1.1 - far) * 3)) return say(M.EARTH | UP, 2.5 - u / 8.4 * 0.9 - (shade ? 1.1 : 0) + (v < -1.4 ? -0.6 : 0.2) + n1 * 0.9 + h * 0.9);
    if (far < 1.9 && h + 0.5 < (1.9 - far) * 0.75) return say(M.EARTH, 2.3 + h * 1.8, false);
    if (shade) { out.lift = -1.2; out.body = false; }
    for (const [px, py, len, q] of paths) {
      const w = v - 0.8, d = u * px + w * py, s = Math.abs(u * py - w * px + (vnoise(d / 3, q, sd + 6) - 0.5) * 2.4);
      if (d > 5 && d < len && s < 0.6 && h + 0.5 < 1.15 - d / len) return say(M.TRAIL, 2.6 + h * 2, false);
    }
  };
}
// Un montoncito donde enterraron huevos. own: es la misma arena, apenas movida; si no, tierra. tracks: las huellas de las aletas.
function cache({ cx, foot, rx, ry, own, tracks, sd }) {
  return (X, Y) => {
    const u = X + 0.5 - cx, v = foot - Y - 0.5, n1 = vnoise(X / 2.4, Y / 2, sd) - 0.5, h = hash(X, Y, sd + 2) - 0.5, r = (u / rx) ** 2 + (v / ry) ** 2 + n1 * 0.6;
    if (r < 1) {
      const L = -u / rx * 0.8 + v / ry * 1.1;
      if (!own) return say(M.WET | UP, 2.7 + L + h * 2);
      out.lift = L * 1.2 + h * 1.6 - 0.2; out.body = true; return;
    }
    if (r < 1.8 && h + 0.5 < 0.22) { if (own) out.lift = h < -0.35 ? -1.2 : 1; else say(M.WET, 2.4, false); return; }
    if (tracks && v < -ry && v > -14) { const a = Math.abs(u + Math.sin(v / 5) * 1.5), q = ((v % 3) + 3) % 3; if ((a > 1.7 && a < 3.4 && q < 1.6) || a < 0.6) out.lift = -1.1; }
  };
}
const seqs = new WeakMap(); let seqN = 0; const idOf = c => seqs.get(c) ?? (seqs.set(c, ++seqN), seqN);   // la cueva sabe de quién es: el agua que tiene adentro la lee nests.js
// La cueva del cangrejo es más chica que el grano del suelo (un hoyo salía cuadrado): la pinta entera nests.js, con grano más fino.
const crabHole = ({ cx, foot, crab }) => (X, Y) => { out.body = ((X + 0.5 - cx) / (crab ? 1.9 : 1.6)) ** 2 + ((foot - Y - 0.5) / (crab ? 1.5 : 1.2)) ** 2 < 1; };
// Un nido de pasto: acá solo queda el lugar pisado, con el pasto aplastado y algo de tierra. Las briznas las pone nests.js.
function bed({ cx, foot, rx, ry, sd }) {
  return (X, Y) => {
    const r = Math.hypot((X + 0.5 - cx) / rx, (foot - Y - 0.5) / ry) + (vnoise(X / 2.6, Y / 2.2, sd) - 0.5) * 0.5;
    if (r < 0.8) return say(M.TRAIL, 1.8);
    if (r < 1.45) { out.lift = r < 1.15 ? -1 : -0.5; out.body = r < 1.05; }
  };
}

// El cráter de una explosión: un tazón hundido visto un poco de costado. La luz viene de arriba a la izquierda, así que esa pared queda
// en sombra y la de enfrente se ilumina. Alrededor, el borde levantado y la tierra que voló, en lenguas. old: de 0 (nuevo) a 1 (tapado).
function crater({ cx, foot, R, old, sd, filled }) {
  const ry = R * 0.74, soft = 1 - old * 0.75;
  return (X, Y) => {
    if (filled?.has((Y >> 3) * 4096 + (X >> 3))) return;
    const u = (X + 0.5 - cx) / R, v = (Y + 0.5 - foot) / ry, a = Math.atan2(v, u), n1 = vnoise(X / 6, Y / 5, sd) - 0.5, n2 = vnoise(X / 2.2, Y / 1.8, sd + 1) - 0.5;
    const r = Math.hypot(u, v) + n1 * 0.22 + (vnoise(Math.cos(a) * 3 + 9, Math.sin(a) * 3 + 9, sd + 2) - 0.5) * 0.2, sun = (u * 0.75 + v * 0.66) / (Math.hypot(u, v) + 0.01);   // sun: 1 en la pared que mira a la luz
    if (r < 1) {
      const wall = Math.sin(Math.max(0, r) ** 1.5 * Math.PI) * 1.15, ledge = Math.abs(((r * 4.2 + n1) % 1 + 1) % 1 - 0.5) < 0.16 && r > 0.45 ? -0.6 : 0;   // ledge: las capas de tierra que quedan a la vista
      const t = 1.7 + r * 0.9 + sun * wall * 2 * soft + (ledge + n2 * 1.3) * soft + old;
      return r < 0.5 + n1 * 0.3 ? say(M.WET | UP, t) : say(M.EARTH | UP, t);
    }
    if (r < 1.2) return old > 0.6 && n2 > 0 ? undefined : say(M.EARTH | UP, 3.1 - sun * 1.5 * soft + (r < 1.07 ? 0.7 : 0) + n2 * 1.2);   // el borde: ahora mira a la luz el lado de arriba a la izquierda
    const reach = 1.3 + (vnoise(Math.cos(a) * 5 + 20, Math.sin(a) * 5 + 20, sd + 3) - 0.25) * 1.1 * (1 - old);     // las lenguas de tierra que voló
    if (r < reach && n2 + 0.5 > (r - 1.1) * 0.9) return say(M.EARTH, 2.6 + n2 * 1.8 - sun * 0.5, false);
    if (r < 1.34 && sun > 0) out.lift = -1.1 * soft;                                                              // su sombra, hacia abajo a la derecha
  };
}
// Una grieta del terremoto: el suelo abierto en una línea quebrada, ancha en el medio y fina en las puntas. Adentro, el hueco negro y la
// pared de tierra del lado que mira a la luz; afuera, terrones. old: de 0 (nueva) a 1 (tapada). shut: casillas donde ya hicieron algo encima.
function crack({ line, old, sd, shut }) {
  const n = line.length - 1, wide = 2.5 * (1 - old * 0.8);
  return (X, Y) => {
    if (shut.has((Y >> 3) * 4096 + (X >> 3))) return;
    const x = X + 0.5 + (vnoise(X / 3, Y / 3, sd) - 0.5) * 2.6, y = Y + 0.5 + (vnoise(X / 3, Y / 3, sd + 1) - 0.5) * 2.6;
    let d = 99, along = 0, side = 0;
    for (let k = 0; k < n; k++) {
      const [ax, ay] = line[k], dx = line[k + 1][0] - ax, dy = line[k + 1][1] - ay, u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), ox = x - ax - dx * u, oy = y - ay - dy * u, e = Math.hypot(ox, oy);
      if (e < d) { d = e; along = (k + u) / n; side = ox * 0.6 + oy * 0.8; }
    }
    if (d > 7) return;
    const w = wide * (0.25 + 0.75 * Math.sin(Math.PI * Math.min(1, along * 0.86 + 0.14))) + (vnoise(X / 2.2, Y / 2, sd + 2) - 0.5) * 0.7, h = hash(X, Y, sd + 3) - 0.5;
    if (d < w) return old > 0.55 ? say(M.WET, 1.4 + h) : say(M.HOLE, d > w - 1 && side < 0 ? 0 : side > w * 0.35 ? 2 : 1);
    if (d < w + 1.2) return say(M.EARTH | UP, side > 0 ? 3.9 + h : 1.7 + h);                          // el borde partido: claro el que mira a la luz
    if (d < w + 3.4 && h + 0.5 < (w + 3.4 - d) * 0.2 * (1 - old)) return say(M.EARTH, 2.6 + h * 2, false);
  };
}
// El agua que desborda entre dos lagos (world/fish-cross.js): una lámina finita que busca lo bajo, con el pasto asomando y un borde de barro.
function brook({ line, w, sd }) {
  const at = {}, bed = bedOf(line, w, sd, at);
  return (X, Y) => {
    if (!bed(X, Y)) return;
    const h = hash(X, Y, sd + 3), { d, k } = at;
    if (d < k) return h > 0.93 && d > k * 0.45 ? undefined : say(M.BROOK, d > k - 1 ? 1 : vnoise(X / 5, Y / 1.4, sd + 5) > 0.7 ? 4 : 2 + (d < k * 0.5 ? 0 : 1));   // alguna mata de pasto queda afuera
    if (d < k + 1.2) return say(M.WET, 1.8 + h, false);
    if (h < (k + 3 - d) * 0.12) return say(M.WET, 2.4 + h, false);
  };
}
// La obsidiana: lascas de vidrio negro paradas, que quedaron donde se enfrió la lava.
function shards({ cx, foot, wear, sd }) {
  const r = k => hash(sd, k, 21), side = r(1) > 0.5 ? 1 : -1, big = (0.82 + r(2) * 0.36) * (1 - wear * 0.14);
  const blades = [[-side * 3, 1, 1.5, 4.5 + r(3) * 2, side], [side * 2.9, 0.6, 1.4, 3.5 + r(4) * 2, -side], [0, 0, 2.1, 7.5 + r(5) * 2, side * 0.6]].slice(wear > 1 ? 1 : 0).map(([a, b, w, h, d]) => [a * big, b, w * big, h * big, d]);   // [centro, pie, medio ancho, alto, inclinación]
  return (X, Y) => {
    const u0 = X + 0.5 - cx, v0 = foot - Y - 0.5, h = hash(X, Y, sd + 2) - 0.5;
    for (let q = blades.length - 1; q >= 0; q--) {
      const [a, b, w, H, D] = blades[q], v = v0 - b, e = v / H, half = w * (1 - e) + 0.35, m = u0 - a - D * e;
      if (v >= 0 && e < 1 && Math.abs(m) <= half) return say(M.GLASS, m < -half * 0.4 ? 3.6 + h : m < half * 0.25 ? (hash(Y, q, sd) > 0.5 ? 2.2 : 4.4) : 0.6 + h);
    }
    const g = (u0 / (6.6 * big)) ** 2 + ((v0 + 0.3) / 2.6) ** 2;                 // alrededor: la sombra y las lascas caídas
    if (g < 1.9 && v0 < 2 && h + 0.5 < (1.9 - g) * (0.12 + wear * 0.13)) return say(M.GLASS, 3.4 + h * 4, false);
    if (g < 1 && v0 < 1.2) { out.lift = u0 > -2 ? -1.3 : -0.8; out.body = false; }
  };
}

// ---- piedras y vetas ----
// Una piedra no tiene dibujo: es un pedazo de sierra que asoma. Acá solo se dice qué forma tiene (por cada columna, dónde pisa, cuánto
// mide el corte y hasta dónde llega la tapa), y ground.js la levanta y la pinta con la misma cuenta que los paredones y las cuevas.
export function cropOf(p) {
  if (p.blocks) return p.blocks;
  const r = k => hash(p.sd, k, 21), side = r(1) > 0.5 ? 1 : -1, k = (0.86 + r(2) * 0.34) * (1 - p.wear * 0.13), low = p.rocky ? 0.8 : 1;
  // [centro, pie, medio ancho, alto del corte, fondo de la tapa], de atrás para adelante
  const B0 = [[side * 1.2, 0.3, 5.2 + r(7) * 1.2, (4.6 + r(8) * 2) * low, 4.6], [-side * 3.8, 0, 3.2 + r(3) * 1.4, (2 + r(4) * 1.2) * low, 3.2], [side * 5.2, 0, 2.2 + r(5), (1.4 + r(6)) * low, 2.4]];
  p.blocks = B0.slice(0, p.wear > 1 ? 2 : 3).map(([a, b, w, h, d], q) => {
    const cx = p.cx + a * k, wide = w * k, high = h * (1 - p.wear * (q ? 0.1 : 0.24)), cols = new Map();
    for (let X = Math.floor(cx - wide); X <= Math.ceil(cx + wide); X++) {
      const u = Math.abs(X + 0.5 - cx) / wide; if (u >= 1) continue;
      const cut = p.wear && !q && (X - cx) * side > wide * (0.35 - p.wear * 0.2) ? 0.5 : 1;                                   // lo que ya le sacaron
      const H = Math.max(1, Math.round(high * (1 - u ** 3.2 * 0.75) * cut + (vnoise(X / 2.4, q * 7, p.sd + 1) - 0.5) * 1.8));
      cols.set(X, [Math.round(p.foot - b + (1 - u * u) * 1.2 + (vnoise(X / 2.8, q * 5, p.sd + 3) - 0.5) * 1.6), H, H + Math.max(1, Math.round(d * k * Math.sqrt(1 - u * u) + (vnoise(X / 2, q * 9, p.sd + 5) - 0.4) * 1.8))]);
    }
    return cols;
  });
  return p.blocks;
}
const inCrop = (p, X, Y) => cropOf(p).some(c => { const q = c.get(X); return q && Y < q[0] && Y >= q[0] - q[2]; });
const crop = p => (X, Y) => { out.body = inCrop(p, X, Y); };
// La veta: corre por adentro de la roca, así que pinta por igual el corte, la tapa y la sierra de alrededor, y se pierde de a poco.
// Contesta qué mineral hay en el punto (0 si es roca pelada) y en out.t cuánto más claro u oscuro es que la roca de ahí.
export const seamTone = () => out.t;
export function seamAt(p, X, Y) {
  if (p.kind !== ORE.IRON && p.kind !== ORE.GOLD && p.kind !== ORE.COAL) return 0;
  const u = X + 0.5 - p.cx, v = p.foot - Y - 3.5, sd = p.sd, far = Math.hypot(u / (p.rocky ? 12 : 9), v / (p.rocky ? 8 : 7)) + p.wear * 0.12;
  if (far > 1.15) return 0;
  const tilt = (hash(sd, 9, 21) > 0.5 ? 1 : -1) * (0.3 + hash(sd, 10, 21) * 0.45), w = (vnoise(X / 5.5, Y / 5, sd + 6) - 0.5) * 4.6, d = v - u * tilt + w, h = hash(X, Y, sd + 7);
  if (p.kind === ORE.COAL) {                                             // un manto negro y ancho, con otro más fino abajo, de borde neto
    const e = Math.abs(d) - 2.7 * (1.1 - far * 0.75), e2 = Math.abs(d + 5.8) - 1.2 * (1.1 - far * 0.8);
    if (Math.min(e, e2) > 0 || (far > 0.9 && h < (far - 0.9) * 3)) return 0;
    out.t = h > 0.9 ? 3 : h < 0.3 ? -0.6 : 0; return M.COAL;
  }
  if (p.kind === ORE.IRON) {                                             // capas de óxido, más anchas cerca del medio, con el corazón más vivo
    const band = Math.abs(((d + 38.6) % 5.6) - 2.8), wide = 1.9 * (1 - far * 0.8) + (vnoise(X / 3.4, Y / 3, sd + 8) - 0.5) * 1.6;
    if (band > wide || (far > 0.85 && h < (far - 0.85) * 3)) return 0;
    out.t = band < wide * 0.45 ? 0.5 : -0.4; return M.RUST;
  }
  const d2 = v + u * (tilt + 0.75 * Math.sign(tilt)) - 1.5 + w * 0.8, a = Math.min(Math.abs(d), u * tilt > -1 ? Math.abs(d2) + 0.12 : 9);   // un hilo de oro que se abre en dos, con el cuarzo al costado
  if (a < 0.62 && h > (far - 0.45) * 1.5) { out.t = h > 0.72 ? 1.3 : 0.2; return M.GOLD; }
  if (a < 1.35 && far < 0.85 && h > 0.25 + far * 0.4) { out.t = 0.1; return M.QUARTZ; }
  return 0;
}

// La cantera: lo que le sacaron a la sierra. No tiene forma propia, la calcula ground.js con las casillas de alrededor (pitAt), para que
// varias picadas juntas sean un solo hueco. Acá solo se avisa qué pedazo hay que volver a pintar.
// Una huella de Pie Grande (ai/bigfoot.js): el pie entero hundido, más ancho adelante, con los dedos marcados y la tierra que levantó alrededor.
// Está dibujada a mano para cada rumbo (x: el pie, t: los dedos, que quedan separados): girada punto por punto no se entendía.
const FOOT = { side: ['xx.t', 'xxxt'], up: ['tt', '.x', 'xx', 'xx'], diag: ['..tt', '.x.t', 'xxx.', 'xx..'] };
function bigStep(o) {
  const c = Math.cos(o.a), s = Math.sin(o.a), k = Math.abs(c) > 0.92 ? 'side' : Math.abs(s) > 0.92 ? 'up' : 'diag', F = FOOT[k], h = F.length, w = F[0].length, x0 = Math.round(o.cx - w / 2), y0 = Math.round(o.foot - h / 2);
  const fx = k === 'up' ? o.s < 0 : c < 0, fy = k === 'side' ? o.s < 0 : s > 0;
  return (X, Y) => {
    const x = X - x0, y = Y - y0, q = F[fy ? h - 1 - y : y]?.[fx ? w - 1 - x : x];
    if (q === 'x' || q === 't') return say(M.WET | UP, (q === 't' ? 1.6 : 0.9) + o.old * 2, false);
    if (o.old < 0.5 && y === h && F[fy ? 0 : h - 1]?.[fx ? w - 1 - x : x] === 'x') out.lift = 1;                       // el borde de abajo, que quedó levantado
  };
}
const nothing = () => () => {};
const quarryDig = (grid, i) => { const x = i % grid.w, y = (i / grid.w) | 0; return { key: 'qua' + i, sig: String(grid.quarry[i]), make: nothing, p: {}, x0: x * G - 5, x1: x * G + 12, y0: y * G - 5, y1: y * G + 14 }; };

// Un pedazo de sierra sin nada especial: no se dibuja, sirve solo para el borde amarillo del que se tocó.
export function rockPatch(grid, i) {
  const x = i % grid.w, y = (i / grid.w) | 0, cx = x * G + 4, cy = y * G + 4, sd = Math.floor(hash(x, y, 419) * 9999);
  const make = () => (X, Y) => { out.body = Math.hypot((X + 0.5 - cx) / 5.2, (Y + 0.5 - cy) / 4.6) + (vnoise(X / 2.7, Y / 2.3, sd % 7) - 0.5) * 0.5 < 1; };
  return { make, p: {}, x0: cx - 8, x1: cx + 8, y0: cy - 8, y1: cy + 8 };
}
// Lo mismo para un campo entero: tiles es el conjunto de sus casillas; up, cuántos puntos sobresalen las plantas de la primera fila.
export function fieldPatch(grid, tiles, up = 0) {
  const W = grid.w; let x0 = W, y0 = grid.h, x1 = 0, y1 = 0;
  for (const i of tiles) { const x = i % W, y = (i / W) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const has = (x, y) => x >= 0 && x < W && tiles.has(Math.floor(y) * W + Math.floor(x));
  const make = () => (X, Y) => { const x = (X + 0.5 + (vnoise(X / 3.1, Y / 3.1, 5) - 0.5) * 2.4) / G, y = Y + 0.5 + (vnoise(X / 3.1, Y / 3.1, 9) - 0.5) * 2.4; out.body = has(x, y / G) || has(x, (y + up) / G); };   // el canto desparejo, como el de la tierra arada
  return { make, p: {}, x0: x0 * G - 3, x1: x1 * G + G + 3, y0: y0 * G - 3 - up, y1: y1 * G + G + 3 };
}

// ---- qué hay en el suelo de este mundo ----
// Dónde pisa cada piedra, apenas corrida de su casilla (world/solid.js y ores.js usan el mismo corrimiento).
export const oreFoot = (x, y, s) => ({ cx: x * G + 4 + Math.round((hash(x, y, s + 78) - 0.5) * 6) / 2, foot: y * G + 7 + Math.round((hash(x, y, s + 80) - 0.5) * 7) / 2 });
const NESTY = c => (c.k === 'caiman' && c.nest && (!c.nest.done || c.nest.open)) || (c.k === 'duck' && (c.eggs > 0 || c.tend) && c.nx != null) || (c.k === 'crab' && c.home != null && !c.ruin) || (c.k === 'scorpion' && (c.home ?? c.site) != null && (c.home != null || c.dug > 0.1));
export function gather(grid, tick) {
  const list = [], W = grid.w;
  const add = (key, sig, make, p, [l, r, up, down]) => list.push({ key, sig: `${sig}|${p.cx}|${p.foot}`, make, p, x0: Math.floor(p.cx - l), x1: Math.ceil(p.cx + r), y0: Math.floor(p.foot - up), y1: Math.ceil(p.foot + down) });
  const seed = (x, y) => Math.floor(hash(Math.floor(x * 8), Math.floor(y * 8), 417) * 9999);
  const s = grid.map.seed ?? 1;
  for (const i of grid.oreList ?? []) {
    const kind = grid.ore[i]; if (!kind) continue;
    const x = i % W, y = (i / W) | 0, left = grid.oreLeft[i] / ORE_HITS[kind], wear = left >= 1 ? 0 : left > 0.45 ? 1 : 2, rocky = onRock(grid, x, y);
    add('ore' + i, `${kind}${wear}${rocky}`, kind === ORE.OBSIDIAN ? shards : crop, { ...oreFoot(x, y, s), kind, wear, rocky, sd: seed(x, y) }, [14, 14, 16, 7]);
  }
  if (grid.quarry) for (let i = 0; i < grid.quarry.length; i++) if (grid.quarry[i] && !grid.ore?.[i] && onRock(grid, i % W, (i / W) | 0)) list.push(quarryDig(grid, i));
  for (const a of grid.anthills ?? []) {
    if (a.dead) continue;
    const T = isTermite(grid, a), k = a.ants < 12 ? 0.6 : 1, p = { cx: a.x * G + (T ? 4 : 4.5), foot: a.y * G + (T ? 6 : 7), sd: seed(a.x, a.y), k };
    T ? add(`ant${a.x},${a.y}`, `T${k}`, termitary, p, [18, 18, 12, 12]) : add(`ant${a.x},${a.y}`, '', anthill, p, [10, 10, 7, 7]);
  }
  for (const b of grid.burrows ?? []) {
    const L = burrowLook(b, tick), k = L.mouse ? 0.42 : L.fox || L.big ? 1.45 : 1, st = L.stage, sd = seed(b.x, b.y), p = { cx: b.x * G + 4, foot: b.y * G + 5.5, sd, side: (sd % 2 ? 1 : -1) * k, fresh: L.fresh || st < 3, broken: L.broken, fed: L.fed };
    if (st === 0) Object.assign(p, { hw: 1.4 * k, hh: 1 * k, fx: 3.6 * k, fy: 1.7 * k });
    else if (st === 1) Object.assign(p, { rx: 4.6 * k, ry: 3 * k, hw: 1.9 * k, hh: 1.6 * k, fx: 4.8 * k, fy: 1.9 * k });
    else Object.assign(p, { rx: 6.8 * k, ry: 5.6 * k, hw: (L.broken ? 2.9 : 2.1) * k, hh: (L.broken ? 3.5 : 2.8) * k, fx: (L.broken ? 7.5 : 5.6) * k, fy: 2.4 * k, turf: st === 3 ? (L.fresh ? 0.6 : 0.8) : 0.25, roots: L.fox || L.big });
    const fq = Math.floor((b.fill ?? 0) * 4); if (fq) Object.assign(p, { hh: p.hh * (1 - fq / 4), hw: p.hw * (1 - fq / 8), fresh: true, roots: false });   // la están tapando
    add('bur' + b.id, `${st}${L.fresh}${L.broken}${L.fed}${fq}`, den, p, [9 * k + 4, 9 * k + 4, 7 * k + 2, 5 * k + 2]);
  }
  for (const o of grid.bearDens ?? []) {
    if (o.cave != null) continue;                                    // es una cueva de piedra: el paredón ya es de la sierra
    const st = o.dmg > 0.75 ? 4 : o.prog >= 1 ? 3 : o.prog > 0.5 ? 2 : o.prog > 0.18 ? 1 : 0, sd = seed(o.x, o.y), fresh = tick - (o.used ?? 0) < 1200 || st < 3, bed = o.bed > 0.4;
    const p = { cx: o.x * G + 4, foot: o.y * G + 7, sd, side: sd % 2 ? 2 : -2, fresh, straw: bed, roots: st > 1 };
    if (st === 0) Object.assign(p, { fx: 5, fy: 2.4, claws: true });
    else if (st === 1) Object.assign(p, { rx: 9, ry: 4.6, hw: 4.2, hh: 2.6, fx: 8, fy: 3, roots: false });
    else if (st === 2) Object.assign(p, { rx: 11.5, ry: 8.5, hw: 3.8, hh: 4.8, fx: 10, fy: 3.8, turf: 0.62 });
    else if (st === 3) Object.assign(p, { rx: 14.5, ry: 11.5, hw: 4.6, hh: 6.6, fx: 8.5, fy: 3, turf: 0.86 });
    else Object.assign(p, { rx: 13, ry: 6.5, hw: 3, hh: 1.8, fx: 7, fy: 2.4, turf: 0.72 });
    const fq = Math.floor((o.fill ?? 0) * 4); if (fq && p.hh) Object.assign(p, { hh: p.hh * (1 - fq / 4), hw: p.hw * (1 - fq / 8), fresh: true, straw: false, shut: false, roots: false });
    add('den' + o.id, `${st}${fresh}${bed}${fq}`, den, p, [19, 19, 14, 8]);
  }
  for (const f of grid.filled ?? []) {                                // una boca que taparon: tierra apisonada, y el pasto que la va cubriendo
    const age = Math.floor((tick - f.at) / TICKS_PER_DAY * 2), k = { mouse: 0.7, fox: 1.4, aardvark: 1.4, termite: 1.4, bear: 1.9 }[f.k] ?? 1, left = 1 - age / 11;
    if (left <= 0) continue;
    const sd = seed(f.x, f.y);
    add(`fil${f.x},${f.y}`, age, den, { cx: f.x * G + 4, foot: f.y * G + 6, sd, side: sd % 2 ? 1 : -1, rx: 4.3 * k * (0.75 + 0.25 * left), ry: 2.9 * k * (0.45 + 0.55 * left), hw: 1, hh: 0, fx: 3.6 * k * left, fy: 0.9 * k * left, turf: 0.3 + age * 0.06 }, [10 * k + 3, 10 * k + 3, 5 * k + 2, 4 * k + 2]);
  }
  for (const b of grid.sowNests ?? []) {
    const old = (tick - b.at) / TICKS_PER_DAY, n = Math.min(6, b.n);
    if (!n || old > 7) continue;
    const gone = Math.max(0, Math.floor((old - 3) * 2) / 9);              // se va deshaciendo de a medio día
    add(`sow${b.x},${b.y}`, `${n}|${gone}`, bed, { nest: true, cx: b.x * G + 4, foot: b.y * G + 5.5, rx: 4 + n * 0.55, ry: 2.9 + n * 0.36, thin: gone, sd: seed(b.x, b.y) }, [12, 12, 9, 9]);
  }
  for (const b of grid.apeNests ?? []) {                              // el nido de hojas del gorila: verde esta noche, marrón y deshecho mañana (ai/gorillas.js)
    const old = (tick - b.at) / TICKS_PER_DAY, n = Math.min(6, b.n ?? 6), dry = Math.min(4, Math.max(0, Math.floor((old - 0.6) * 4))), gone = Math.max(0, Math.floor((old - 1.2) * 5)) / 9;
    if (!n || old > 2.5) continue;
    add(`ape${b.x},${b.y}`, `${n}|${dry}|${gone}`, bed, { nest: true, leaf: true, cx: b.x * G + 4, foot: b.y * G + 5.5, rx: (b.big ? 5.2 : 4.4) + n * 0.45, ry: (b.big ? 3.3 : 2.8) + n * 0.28, n, dry: dry / 4, thin: gone, sd: seed(b.x, b.y) }, [12, 12, 9, 9]);
  }
  for (const q of grid.bigSteps ?? []) {
    const old = Math.max(0, Math.floor((tick - q.at) / STEPS_LAST * 4) / 4); if (old >= 1) continue;
    add(`big${q.at}|${q.x}`, `${old}`, bigStep, { cx: q.x * G, foot: q.y * G, a: q.a, s: q.s, old }, [4, 4, 4, 4]);
  }
  for (const q of grid.clayPits ?? []) add(`cly${q.x},${q.y}`, q.n, clayPit, { cx: q.x * G + 4, foot: q.y * G + 4, sd: seed(q.x, q.y), rx: 2.4 + q.n * 0.5, ry: 1.6 + q.n * 0.4 }, [7, 7, 5, 5]);   // de donde sacaron barro (world/pottery.js)
  for (const r of grid.rills ?? []) {                                  // la crecida que junta dos lagos (world/fish-cross.js)
    const wq = fullness(r), line = lineOf(r, W), xs = line.map(q => q[0]), ys = line.map(q => q[1]);
    list.push({ key: `ril${r.a}-${r.b}`, sig: `${wq}|${r.path.length}|${r.path[1]}`, make: brook, p: { line, w: wq, sd: seedOf(r) }, x0: Math.min(...xs) - 11, x1: Math.max(...xs) + 11, y0: Math.min(...ys) - 11, y1: Math.max(...ys) + 11 });
  }
  for (const c of grid.craters ?? []) {
    const old = Math.floor(craterAge(c, tick) * 8) / 8, R = c.r * G * (1 - old * 0.3), filled = new Set(c.fill.map(i => ((i / W) | 0) * 4096 + i % W));
    add(`crt${c.seed}|${c.at}`, `${old}|${c.fill.length}`, crater, { cx: Math.round(c.x * G), foot: Math.round(c.y * G), R, old, filled, sd: c.seed }, [R * 2.1, R * 2.1, R * 1.6, R * 1.6]);
  }
  for (const c of grid.cracks ?? []) {
    const old = Math.floor(crackAge(c, tick) * 6) / 6, line = c.pts.map(([x, y]) => [x * G, y * G]), xs = line.map(q => q[0]), ys = line.map(q => q[1]), shut = new Set();
    if (old >= 1) continue;
    const x0 = Math.min(...xs) - 9, x1 = Math.max(...xs) + 9, y0 = Math.min(...ys) - 9, y1 = Math.max(...ys) + 9;
    for (let ty = Math.floor(y0 / G); ty <= y1 / G; ty++) for (let tx = Math.floor(x0 / G); tx <= x1 / G; tx++) if (!grid.inside(tx, ty) || !canCrack(grid, ty * W + tx)) shut.add(ty * 4096 + tx);
    let sig = 0; for (const v of shut) sig = (sig * 31 + v) % 1000003;
    list.push({ key: `crk${c.seed}|${c.at}|${c.pts[0]}`, sig: `${old}|${sig}`, make: crack, p: { line, old, shut, sd: c.seed }, x0: Math.floor(x0), x1: Math.ceil(x1), y0: Math.floor(y0), y1: Math.ceil(y1) });
  }
  const cs = grid.critterState;
  for (const n of cs?.tortNests ?? []) add(`tor${n.x},${n.y}`, '', cache, { cx: n.x * G, foot: n.y * G, rx: 3.4, ry: 1.9, sd: seed(n.x, n.y) }, [6, 6, 4, 4]);
  for (const n of cs?.turtleNests ?? []) add(`tur${n.x},${n.y}`, '', cache, { cx: n.x * G, foot: n.y * G, rx: 4.6, ry: 2.6, own: true, tracks: true, sd: seed(n.x, n.y) }, [8, 8, 5, 15]);
  for (const f of cs?.crabFalls ?? []) {                              // la cueva de cangrejo que tiró abajo el agua: queda la hoyita, que se va borrando
    const old = Math.floor((tick - f.at) / TICKS_PER_DAY * 4), x = f.i % W, y = (f.i / W) | 0; if (old >= FALL_DAYS * 4 || old < 0) continue;
    add(`caf${f.i}`, `${old}`, nothing, { crab: true, fall: old / (FALL_DAYS * 4), kid: f.kid, cx: x * G + 4, foot: y * G + 5, sd: seed(x, y) }, [5, 5, 4, 4]);
  }
  for (const c of grid.critters ?? []) {
    if (c.gone || !NESTY(c)) continue;
    if (c.k === 'crab') { const x = c.home % W, y = (c.home / W) | 0, wet = i => !!grid.lakeWet?.[i]; const worn = (c.dmg ?? 0) > 0.66 ? 2 : (c.dmg ?? 0) > 0.25 ? 1 : 0; add(`cra${c.home}`, `${c.plug ? 1 : 0}${worn}${c.young ? 'j' : ''}|${idOf(c)}`, crabHole, { crab: true, o: c, worn, kid: !!c.young, side: wet(c.home + 1) || wet(c.home + 1 + W) ? -1 : wet(c.home - 1) || wet(c.home - 1 + W) ? 1 : 0, plug: !!c.plug, cx: x * G + 4, foot: y * G + 5, sd: seed(x, y) }, [5, 5, 4, 4]); }
    else if (c.k === 'scorpion') { const i = c.home ?? c.site, x = i % W, y = (i / W) | 0, st = c.home != null ? 3 : Math.floor(c.dug * 3); add(`sco${i}`, `${st}${c.young ? 'j' : ''}`, crabHole, { sting: true, st, kid: !!c.young, cx: x * G + 4, foot: y * G + 5, sd: seed(x, y) }, [5, 5, 4, 4]); }
    else if (c.k === 'duck') add(`duc${c.nx},${c.ny}`, '', bed, { nest: true, cx: c.nx * G, foot: c.ny * G - 1, rx: 4.4, ry: 3, sd: seed(c.nx, c.ny) }, [8, 8, 6, 6]);
    else add(`cai${c.nest.x},${c.nest.y}`, '', bed, { nest: true, cx: c.nest.x * G, foot: c.nest.y * G - 1, rx: 6, ry: 4, heap: true, sd: seed(c.nest.x, c.nest.y) }, [10, 10, 8, 8]);
  }
  return list;
}
// Qué hay de esta obra en el punto (X, Y). El resultado se pisa en la próxima llamada.
export function digAt(w, X, Y, white) {
  out.m = 0; out.t = 0; out.lift = 0; out.body = false;
  (w.at ??= w.make(w.p))(X, Y, white);
  if (out.body && w.dry && !w.dry(X, Y)) { out.body = false; out.m = 0; }      // una piedra termina donde empieza el agua (ground.js): ahí no hay roca pintada
  return out;
}
// La elegida: el borde amarillo que sigue su forma.
export function drawDigPick(ctx, cam, w) {
  if (!w) return;
  if (!w.edge) {
    const c = document.createElement('canvas'), bw = c.width = w.x1 - w.x0 + 3, bh = c.height = w.y1 - w.y0 + 3, x = c.getContext('2d');
    const inn = (a, b) => { const o = digAt(w, w.x0 - 1 + a, w.y0 - 1 + b, false); return o.body; };
    x.fillStyle = '#f2c94c';
    for (let b = 0; b < bh; b++) for (let a = 0; a < bw; a++) if (!inn(a, b) && (inn(a - 1, b) || inn(a + 1, b) || inn(a, b - 1) || inn(a, b + 1))) x.fillRect(a, b, 1, 1);
    w.edge = c;
  }
  const S = TILE * cam.z / G;
  ctx.drawImage(w.edge, cam.x + (w.x0 - 1) * S, cam.y + (w.y0 - 1) * S, w.edge.width * S, w.edge.height * S);
}

// ---- caminos ----
// El sendero es pasto pisado con la tierra asomando; el de tierra, dos huellas con el lomo en el medio; el de piedra, cantos
// desparejos hundidos en la tierra. Corren de centro a centro de las casillas, también en diagonal, y así doblan en curva.
const HALF = [0, 1.7, 3.1, 0];
export function roadsIn(grid, stone, OX, OY, bw, bh, s) {
  const { road, w, h } = grid, rd = (x, y) => (x >= 0 && y >= 0 && x < w && y < h ? road[y * w + x] : 0);
  const tx0 = Math.floor(OX / G) - 1, ty0 = Math.floor(OY / G) - 1, tx1 = Math.floor((OX + bw) / G) + 1, ty1 = Math.floor((OY + bh) / G) + 1;
  let any = false;
  for (let y = ty0; y <= ty1 && !any; y++) for (let x = tx0; x <= tx1; x++) if (rd(x, y)) { any = true; break; }
  if (!any) return null;
  const P = new Float32Array(bw * bh).fill(-9), lvl = new Uint8Array(bw * bh), off = new Float32Array(bw * bh).fill(9);
  const ctr = (x, y) => [x * G + 4 + (hash(x, y, s + 181) - 0.5) * 2, y * G + 4 + (hash(x, y, s + 182) - 0.5) * 2], rad = (x, y) => HALF[rd(x, y)] + (hash(x, y, s + 183) - 0.5) * 0.7;
  const seg = (x, y, x2, y2) => {
    const la = rd(x, y), lb = rd(x2, y2);
    if (!la || !lb || (la === 3 && lb === 3)) return;
    const [ax, ay] = ctr(x, y), [bx, by] = ctr(x2, y2), ra = la === 3 ? rad(x2, y2) : rad(x, y), rb = lb === 3 ? ra : rad(x2, y2), l1 = la === 3 ? lb : la, l2 = lb === 3 ? la : lb;
    const dx = bx - ax, dy = by - ay, LL = dx * dx + dy * dy, len = Math.sqrt(LL) || 1, R = Math.max(ra, rb) + 2;
    for (let Y = Math.max(OY, Math.floor(Math.min(ay, by) - R)); Y < Math.min(OY + bh, Math.max(ay, by) + R); Y++) for (let X = Math.max(OX, Math.floor(Math.min(ax, bx) - R)); X < Math.min(OX + bw, Math.max(ax, bx) + R); X++) {
      const u = X + 0.5 - ax, v = Y + 0.5 - ay, k = LL ? Math.max(0, Math.min(1, (u * dx + v * dy) / LL)) : 0, d = ra + (rb - ra) * k - Math.hypot(u - dx * k, v - dy * k), o = (Y - OY) * bw + X - OX;
      if (d > P[o]) { P[o] = d; lvl[o] = k + (hash(X, Y, s + 184) - 0.5) * 0.5 < 0.5 ? l1 : l2; off[o] = LL ? (u * dy - v * dx) / len : 9; }
    }
  };
  for (let y = ty0; y <= ty1; y++) for (let x = tx0; x <= tx1; x++) {
    const r = rd(x, y);
    if (!r) continue;
    if (r < 3) seg(x, y, x, y);
    seg(x, y, x + 1, y); seg(x, y, x, y + 1);
    if (!rd(x + 1, y) && !rd(x, y + 1)) seg(x, y, x + 1, y + 1);
    if (!rd(x - 1, y) && !rd(x, y + 1)) seg(x, y, x - 1, y + 1);
  }
  return (X, Y) => {
    out.m = 0;
    const tx = X >> 3, ty = Y >> 3, n1 = vnoise(X / 3.2, Y / 2.8, s + 185) - 0.5, n2 = vnoise(X / 1.8, Y / 1.5, s + 186) - 0.5, g = hash(X, Y, s + 187) - 0.5;
    if (rd(tx, ty) === 3 || rd(tx - 1, ty) === 3 || rd(tx + 1, ty) === 3 || rd(tx, ty - 1) === 3 || rd(tx, ty + 1) === 3) {
      const q = lerpArr(stone, w, h, (X + 0.5) / G, (Y + 0.5) / G) + n1 * 0.28;
      if (q > 0.42) {
        const c = cobble(X, Y, s + 188);
        if (c.gap || (q < 0.52 && c.id < 0.4)) say(M.DIRT, 1 + g); else say(M.STONE, 4.1 + (c.id - 0.5) * 1.1 + c.rim * 0.7);   // en los bordes faltan piedras
        return out;
      }
    }
    const o = (Y - OY) * bw + X - OX, v = P[o] + n1 * 1.7;
    if (v <= 0) return out;
    if (lvl[o] === 1) { if (v + n2 * 3 > 0.75) say(M.TRAIL, 2.8 + n1 * 1.2 + n2 * 1.3 + g * 0.4); return out; }
    const a = Math.abs(off[o]), rut = a > 1 && a < 2.1 && vnoise(X / 7, Y / 7, s + 189) > 0.3;
    if (g < -0.488) say(M.PEBBLE, 4); else say(M.DIRT, 3 + n1 * 1.2 + n2 * 1.1 + g * 0.35 - (rut ? 0.9 : 0) + (a < 0.6 ? 0.35 : 0));
    return out;
  };
}
// Cantos de piedra de forma despareja: la junta (gap), cuál es (id) y si el punto está del lado de la luz (rim).
const cob = { gap: false, id: 0, rim: 0 };
function cobble(X, Y, s) {
  const CW = 4.4, CH = 3.4, cx = Math.floor(X / CW), cy = Math.floor(Y / CH);
  let d1 = 1e9, d2 = 1e9, ax = 0, ay = 0;
  for (let b = cy - 1; b <= cy + 1; b++) for (let a = cx - 1; a <= cx + 1; a++) {
    const x = (a + 0.2 + hash(a, b, s) * 0.6 + (b & 1) * 0.4) * CW, y = (b + 0.25 + hash(a, b, s + 1) * 0.5) * CH, d = Math.hypot(x - X, (y - Y) * 1.2);
    if (d < d1) { d2 = d1; d1 = d; ax = x; ay = y; cob.id = hash(a, b, s + 2); } else if (d < d2) d2 = d;
  }
  cob.gap = d2 - d1 < 0.7; cob.rim = X - ax + (Y - ay) * 1.3 < -0.4 ? 1 : X - ax + (Y - ay) * 1.3 > 1 ? -1 : 0;
  return cob;
}
