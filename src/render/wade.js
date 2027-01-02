// Cuánto se hunde el que camina por el agua. Hasta la v566 solo se hundían los que nadaban: el que cruzaba el agua que desborda entre dos
// lagos, o pisaba la orilla mojada, se veía entero y con su sombra, como si flotara (lo señaló el dueño el 28 dic).
// Una sola cuenta para todos, en puntos del cuerpo (32 por casilla): la hondura crece hacia adentro, igual que para la garza. Al alto el agua
// le tapa las patas; el bajo, cuando deja de hacer pie, flota (floatOf en beasts.js, FLOAT acá) y nada.
// Una vaca o un caballo nadando muestran la cabeza, el cuello y apenas la línea del lomo (madbarn.com/can-horses-swim): ese es el tope.
import { bedOf, fullness, lineOf, seedOf } from '../world/brook.js';
import { isleTile } from '../world/ice-isle.js';
import { depthOf, shoreOf } from '../world/wave.js';
import { depthAt } from './water.js?v=953';

const G = 8, DEEP = 8;                                                      // lo más hondo que se camina
const rowsOf = d => (d > 0 ? Math.min(DEEP, 1.5 + d * 8.5) : 0);
// La crecida: el cauce de cada una se arma una vez y se guarda hasta que cambie de ancho o de camino.
const beds = new WeakMap();
function bedFor(r, W) {
  const w = fullness(r), key = `${w}|${r.path.length}|${r.path[1]}`; let b = beds.get(r);
  if (!b || b.key !== key) {
    const line = lineOf(r, W), xs = line.map(p => p[0]), ys = line.map(p => p[1]), out = {};
    beds.set(r, b = { key, out, at: bedOf(line, w, seedOf(r), out), x0: Math.min(...xs) - 11, x1: Math.max(...xs) + 11, y0: Math.min(...ys) - 11, y1: Math.max(...ys) + 11 });
  }
  return b;
}
// A cuántas casillas de la orilla está ese punto, adentro de la crecida o de lo que entró con la gran ola (0: en seco).
export function brookDepth(grid, x, y) {
  let best = 0; const V = grid.wave;
  if (V && shoreOf(V, x, y) > 0) best = Math.max(0, depthOf(V, x, y, (grid.tickNow ?? 0) + (grid.tickAlpha ?? 0)));   // el agua que la gran ola dejó en tierra (world/wave.js)
  if (grid.rills?.length) {
    const X = Math.floor(x * G), Y = Math.floor(y * G);
    for (const r of grid.rills) { const b = bedFor(r, grid.w); if (X < b.x0 || X > b.x1 || Y < b.y0 || Y > b.y1 || !b.at(X, Y)) continue; best = Math.max(best, (b.out.k - b.out.d) / G); }
  }
  return best;
}
// Los puntos que se hunde quien pisa ahí con los pies en (x, y). i: su casilla. En una casilla de agua, el que no nada está parado sobre algo (un muelle,
// un bote, el hielo), salvo que vaya cruzando a pie (ford: world/ford.js).
export function wadeRows(grid, x, y, i, lake = true, ford = false) {
  if (grid.built?.[i] === 18) return 0;                                      // sobre un puente va en seco (world/bridge.js)
  const b = rowsOf(brookDepth(grid, x, y)); if (!lake || b >= DEEP) return b;
  const wet = grid.lakeWet; if (!wet || (wet[i] && !ford) || isleTile(grid.map, i)) return b;
  return Math.max(b, rowsOf(depthAt(x, y)));
}
// Entra y sale de a poco. m: la memoria de ese cuerpo.
export function ease(m, want, ms) {
  const dt = ms - (m.sinkAt ?? -1e9); m.sinkAt = ms;
  m.sink = dt > 600 || dt < 0 || m.sink == null ? want : m.sink + (want - m.sink) * (1 - Math.exp(-dt / 130));
  if (Math.abs(m.sink - want) < 0.05) m.sink = want;
  return m.sink;
}
// Lo de abajo del agua: las filas del cuadro desde row hasta el final, de a dos, cada vez más apagadas. (x, y): dónde cae la esquina del cuadro entero.
export function fadeRows(ctx, img, row, x, y, S) {
  const a = ctx.globalAlpha, h = img.height;
  for (let n = 0; row < h && n < 7; row += 2, n++) {
    const m = Math.min(2, h - row); ctx.globalAlpha = a * (0.44 - n * 0.06);
    ctx.drawImage(img, 0, row, img.width, m, x, y + row * S, img.width * S, m * S);
  }
  ctx.globalAlpha = a;
}
// El agua contra el cuerpo: unas ondas cortadas en la superficie, que se abren cuando se mueve. half: medio ancho del cuerpo. Van en puntos de P.
export function ripples(ctx, x, y, half, P, ms, seed, moving) {
  const w = (u, dy, len, al) => { ctx.fillStyle = `rgba(222,241,250,${al})`; ctx.fillRect(Math.round(x + u * P), Math.round(y + dy * P), Math.max(1, Math.round(len)) * Math.ceil(P), Math.ceil(P)); };
  const k = Math.floor(ms / (moving ? 170 : 420) + seed) % 4, h = half / P;
  w(-h - k * 0.7, 0, h * 0.42, 0.5); w(h * 0.45 + k * 0.7, 0, h * 0.5, 0.5); w(-h * 0.35 + (k & 1), 0, h * 0.4, 0.34);
  w(-h * 0.8 - k, 1.6, h * 0.55, 0.24); w(h * 0.2 + k, 1.6, h * 0.5, 0.24);
}

// ---- las criaturas chicas (critters.js) ----
// Cuánto se hunde cada una cuando flota, en puntos de su dibujo.
export const FLOAT = { anteater: 8, jaguar: 8, polar: 10, monkey: 9, tortoise: 5, fairy: 5, squirrel: 6, hedgehog: 6, chameleon: 9, lizard: 5, scorpion: 4, mole: 5, crab: 3, duck: 3, eagle: 5, vulture: 6, owl: 5, penguin: 8, seal: 5, leopard: 6, seaotter: 5, kraken: 4, octopus: 4, axolotl: 3, parrot: 4, toucan: 4, heron: 0, caiman: 4, turtle: 4, sloth: 7 };
const WALKS = new Set(['anteater', 'jaguar', 'monkey', 'tortoise', 'fairy', 'squirrel', 'hedgehog', 'chameleon', 'lizard', 'scorpion', 'mole', 'eagle', 'vulture', 'owl', 'parrot', 'toucan', 'sloth']);   // a los demás ya los hunde su propio dibujo en el lago
// size: cuánto mide un punto suyo respecto de los de 32 por casilla. Devuelve puntos de su dibujo.
export function critterSink(grid, c, size, ms) {
  const top = FLOAT[c.k]; if (!top) return 0;
  const own = c.swim && (c.k === 'sloth' || c.k === 'crab') || c.stroke || (c.k === 'crab' && c.s === 'dip');
  let want = 0;
  if (!own && !c.aloft && !(c.rz > 0.1) && !c.climb && c.cp == null) {
    const i = Math.floor(c.y) * grid.w + Math.floor(c.x), walks = WALKS.has(c.k), g = c.young ? 0.55 : 0.4 + 0.6 * (c.sz ?? 1);
    want = Math.min(top * g, walks && c.swim ? top : wadeRows(grid, c.rx, c.ry, i, walks, walks && !!c.ford) / size);
  }
  if (!want && !c._wade?.sink) return 0;
  return Math.round(ease(c._wade ??= {}, want, ms));
}

// ---- pelear nadando ---- Hasta la v586 el que pegaba en el agua se veía nadar y nada más (lo señaló el dueño el 28 dic). El que nada no tiene dónde
// hacer pie: para pegar patalea, saca el pecho del agua, se tira encima del otro y vuelve a caer. u: en ticks, 0 cuando el golpe llega.
const soft = v => (v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v));
export const lift = u => (u < -4 || u > 7 ? 0 : u < 0 ? soft((u + 4) / 3.4) : 1 - soft(u / 7));                    // cuánto asoma de más, 0 a 1
export const dart = u => (u < -7 || u > 7 ? 0 : u < -3 ? -0.45 * soft((u + 7) / 3) : u < 0 ? -0.45 + 1.45 * soft((u + 3) / 2.6) : 1 - soft(u / 7));   // toma envión para atrás y sale
// La salpicadura del golpe: agua que salta entre los dos y la espuma que se abre al caer. (x, y): la superficie, adelante del que pega; dir: hacia dónde; k: su tamaño.
export function strikeWash(ctx, x, y, dir, P, u, seed, k = 1) {
  if (u < -1.5 || u > 8) return;
  const a = (u + 1.5) / 9.5, n = Math.round(9 + 5 * Math.min(2, k)), dot = Math.max(1, Math.round(P)), rnd = i => { const v = Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453; return v - Math.floor(v); };
  for (let i = 0; i < n; i++) {
    const side = rnd(i) - 0.42, vx = side * 15 * k, up = (4 + rnd(i + 40) * 9) * Math.sqrt(k), h = up * 4 * a * (1 - a) * (0.7 + 0.3 * rnd(i + 80)), s = a < 0.6 && i % 4 === 0 ? 2 : 1;
    if (h < 0.4 && a > 0.5) continue;
    ctx.fillStyle = i % 3 ? `rgba(196,232,246,${0.95 - a * 0.4})` : `rgba(246,253,255,${1 - a * 0.35})`;
    ctx.fillRect(Math.round(x + dir * (side * 11 * k + vx * a) * P), Math.round(y - h * P), s * dot, s * dot);
  }
  const w = (3 + a * 9) * k; ctx.fillStyle = `rgba(236,249,255,${0.85 * (1 - a)})`;
  for (const [f, dy, len] of [[-1, 0, 3], [0.55, 0, 3.4], [-0.45, 1.5, 4.4], [0.1, -1, 2.4]]) ctx.fillRect(Math.round(x + f * w * P), Math.round(y + dy * P), Math.round(len * P), dot);
}
