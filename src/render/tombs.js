// Lo de despedir a los muertos (world/farewell.js): el cuerpo envuelto, la tumba abierta, la pira y las tumbas.
// Cada tumba es distinta: la de tierra tiene una lápida o una estela de madera con su nombre y flores; la de la pira, un redondel de
// piedras con las cenizas; la del rey, una losa alta con su corona, escalones y el paño de su reino.
import { Art, M, dye, made, nz, boulder, timber, rubble, ring, blaze } from './build-kit.js?v=898';
import { vnoise } from './noise.js';

const HIDE = dye('#8a6242'), PALE = dye('#b8946a'), BONE = dye('#e6dcc0');
const mound = (a, cx, cy, rx, ry, k = 3) => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry, e = u * u + v * v + (vnoise(x / 2.2, y / 1.7, 8) - 0.5) * 0.45; if (e < 1) a.put(x, y, M.soil, k - v * 1.1 - u * 0.4 + (vnoise(x / 1.6, y / 1.4, 21) > 0.62 ? 0.8 : 0)); } };

// El cuerpo envuelto, de costado (la cabeza a la derecha), sobre dos palos con ramas atravesadas. En el punto fino de los aldeanos.
export const shroudFrame = (color = null, young = false, litter = true) => made(`SHROUD|${color}|${young ? 1 : 0}|${litter ? 1 : 0}`, () => {
  const a = new Art(38, 15), n = young ? 17 : 25, x0 = 6, T = M.cloth, band = color ? dye(color) : M.rope;
  if (litter) { a.line(0, 13, 37, 12, M.bark, 3, 1, 2); for (let x = 4; x < 34; x += 4) a.box(x, 11, 2, 2, M.log, 2.4); }
  for (let i = 0; i < n; i++) {                                              // pies, piernas, hombros y cabeza bajo la tela
    const u = i / (n - 1), h = u < 0.06 ? 5 : u < 0.14 ? 6 : u < 0.5 ? 5 + u * 3 : u < 0.76 ? 7.5 : u < 0.82 ? 5.5 : u < 0.97 ? 6.5 : 4;
    for (let j = 0; j < h; j++) { const y = 11 - j, v = j / h, fold = Math.sin(i * 0.9 + j * 0.5) > 0.72 ? -0.8 : 0; a.put(x0 + i, y, T, 1.8 + v * 2.9 + fold); }
  }
  for (const u of [0.12, 0.42, 0.72]) { const x = x0 + Math.round(u * n); for (let y = 3; y < 12; y++) if (a.has(x, y)) a.put(x, y, band, y < 6 ? 4 : y > 9 ? 1.8 : 3); }
  if (color) for (let i = Math.round(n * 0.44); i < Math.round(n * 0.7); i++) for (let y = 3; y < 9; y++) if (a.has(x0 + i, y)) a.put(x0 + i, y, y === 8 ? M.gold : band, y === 8 ? 4 : y < 5 ? 4.2 : 3);
  return a.done();
});

// El neandertal, acostado de lado sobre un cuero, con las piernas encogidas y la mano bajo la cabeza (world/neander-rites.js). La cabeza a la derecha.
export const curledFrame = (look, young = false) => made(`CURLED|${look.skin}|${look.hair}|${young ? 1 : 0}`, () => {
  const a = new Art(38, 15), S = dye(look.skin ?? '#cf9270'), H = dye(look.hair ?? '#5a3a24'), k = young ? 0.72 : 1, cx = 19, oval = (x, y, rx, ry, m, t) => { for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) if ((i / (rx + 0.3)) ** 2 + (j / (ry + 0.3)) ** 2 <= 1) a.put(Math.round(cx + x * k + i * k), Math.round(13 + (y + j) * k), m, t - j * 0.45 - i * 0.05); };
  for (let i = -15; i <= 15; i++) for (let j = 0; j < 3; j++) if (Math.abs(i) < 15 - (j === 2 ? 2 : 0)) a.put(Math.round(cx + i * k), 12 + j, PALE, 3.4 - j * 0.7 + (nz(i, j, 3) > 0.8 ? -0.6 : 0));   // el cuero de abajo
  oval(-1, -5, 8, 4, HIDE, 3.2); oval(-8, -4, 4, 3, HIDE, 2.8);                // la espalda y la cadera, con su ropa
  oval(-3, -2, 6, 1, S, 3.4); oval(3, -1, 3, 1, S, 2.8);                        // los muslos hacia el pecho y las piernas dobladas
  oval(10, -5, 3, 3, S, 3.8); oval(11, -7, 3, 2, H, 3); oval(8, -6, 1, 3, H, 2.4); oval(11, -2, 2, 0, S, 3);   // la cabeza, el pelo y la mano debajo
  return a.done();
});

// La tumba abierta: el pozo, de más chico a más hondo, y la tierra sacada a un costado. fill: cuánto la taparon.
export const graveFrame = (dug, fill = 0) => made(`GRAVE|${Math.round(dug * 5)}|${Math.round(fill * 5)}`, () => {
  const a = new Art(30, 18), d = Math.round(dug * 5) / 5, f = Math.round(fill * 5) / 5, rx = 4 + 5 * d, ry = 2 + 2.6 * d, cx = 11, cy = 11;
  if (f < 1) mound(a, 24, 10, 1.5 + 4 * d * (1 - f), 1.5 + 3.4 * d * (1 - f), 3.2);
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry, e = Math.abs(u) ** 3 + Math.abs(v) ** 3 + (nz(x, y, 4) - 0.5) * 0.2;
    if (e < 1) a.put(x, y, v < -0.35 ? M.soil : M.wet, v < -0.35 ? 1.6 : 0.6 + d * 0.2 + f * 2); else if (e < 1.5) a.put(x, y, M.soil, 3.2);
  }
  if (f > 0.35) mound(a, cx, cy, rx * f, ry * f, 3.2);
  return a.done();
});

// La pira: troncos cruzados; prendida, con sus llamas.
export const pyreFrame = (n, f = -1) => made(`PYRE|${n}|${f}`, () => {
  const a = new Art(38, 34), k = Math.round(n * 4), G = 30;
  const L = [[3, G - 3, 15, 2.6], [19, G - 3, 15, 2.8], [6, G - 6, 13, 3], [18, G - 6, 14, 3.2]];
  for (const [x, y, w, t] of L.slice(0, k)) timber(a, x, y, w, t);
  if (k > 1) for (const x of [9, 19, 28]) { a.box(x, G - 7, 3, 7, M.bark, 3); a.box(x + 2, G - 7, 1, 7, M.bark, 1.6); a.box(x, G - 8, 3, 1, M.rope, 3.4); }
  return a.done();
});
export const pyreFire = f => made(`PYREF|${f}`, () => { const a = new Art(38, 38); blaze(a, 12, 34, 15, 17, f); blaze(a, 26, 34, 14, 15, (f + 2) % 4); blaze(a, 19, 35, 17, 22, (f + 1) % 4); return a.done(); });

const FLOWERS = [dye('#e06a94'), M.gold, M.white, dye('#8a7ae0'), dye('#e08a4a')];
const bunch = (a, x, y, k) => { a.box(x, y, 3, 2, M.leaf, 2.4 + (k & 1)); a.put(x + (k & 1), y - 1, FLOWERS[k % 5], 4); a.put(x + 2, y, FLOWERS[(k + 2) % 5], 3.4); a.put(x + 1, y, FLOWERS[k % 5], 3); };
// o: { rite, rank, color, seed (0..9), fresh (la tierra recién movida) }
<<<<<<< HEAD
export const tombFrame = (o, snow = 0) => made(`TOMB|${o.rite}|${o.rank === 'king' ? o.color : ''}|${o.seed}|${o.fresh ? 1 : 0}|${snow}|${o.beast ? 1 : 0}${o.flowers ? 1 : 0}${o.horn ? 1 : 0}`, () => {
=======
export const tombFrame = (o, snow = 0) => made(`TOMB|${o.rite}|${o.rank === 'king' ? o.color : ''}|${o.seed}|${o.fresh ? 1 : 0}|${snow}${o.nea ? `|N${o.gifts ?? ''}` : ''}`, () => {
>>>>>>> origin/main
  const s = o.seed;
  if (o.rank === 'king') {                                                 // 40x40, apoyada en y=38
    const a = new Art(40, 40), C = dye(o.color ?? '#d23a4a');
    for (const [x, y, w, k] of [[2, 32, 36, 2.6], [5, 28, 30, 3.2]]) { for (let j = 0; j < 5; j++) for (let i = 0; i < w; i++) rubble(a, x + i, y + j, i, j, j === 0 ? k + 1.4 : k - j * 0.25, M.stone, 9); a.sky(x, y, w); }
    for (let y = 4; y < 29; y++) for (let x = 11; x < 29; x++) { const u = (x + 0.5 - 20) / 9, top = 4 + (Math.abs(u) ** 2.4) * 5; if (y < top) continue; a.put(x, y, M.stone, 3.9 - u * 1.2 - (y - 4) * 0.02 + (vnoise(x / 3, y / 3, 12) > 0.66 ? -0.6 : 0)); }
    a.sky(12, 4, 16, 3);
    for (let y = 12; y < 28; y++) for (let x = 14; x < 26; x++) { const e = y > 23 && Math.abs(x + 0.5 - 20) < (y - 23) * 1.2; if (!e) a.put(x, y, C, 3.5 - (x - 14) * 0.08 + Math.sin(x * 1.3) * 0.5); }   // el paño, partido abajo
    a.box(13, 11, 14, 1, M.gold, 4); a.box(13, 12, 14, 1, M.gold, 2);
    a.box(16, 18, 8, 2, M.gold, 3); for (const x of [16, 19, 23]) { a.box(x, 15, 1, 3, M.gold, 4); a.put(x, 14, M.gold, 5); } a.box(16, 17, 8, 1, M.gold, 4.4); a.put(18, 18, dye('#c03a4a'), 3); a.put(21, 18, dye('#4a7ac0'), 3.4);   // la corona
    for (const x of [6, 31]) { a.box(x, 22, 3, 7, M.stone, 2.6); a.box(x, 22, 3, 1, M.stone, 4.4); a.box(x, 19, 3, 3, M.fire, 3.6); a.put(x + 1, 18, M.fire, 4.6); }   // dos lámparas
    bunch(a, 11, 30, s); bunch(a, 25, 30, s + 3); bunch(a, 18, 35, s + 1);
    return a.done(snow, 2);
  }
  const a = new Art(24, 24);                                               // 24x24, apoyada en y=22
  if (o.nea) {                                                             // la de los neandertales: un montículo bajo, piedras alrededor y una laja encima
    const st = ring(12, 17, 9, 3.8, 9, s); for (const [x, y, d, k] of st) if (d <= 0) boulder(a, x, y, 4, 3, k);
    mound(a, 12, 17.5, 8, 3.2, 3.2);
    for (let y = 12; y < 18; y++) for (let x = 6; x < 18; x++) { const u = (x + 0.5 - 12) / (5.4 + (s & 1)), v = (y + 0.5 - 15) / 2.6; if (u * u + Math.abs(v) ** 3 + (nz(x, y, s) - 0.5) * 0.25 < 1) a.put(x, y, M.stone, y > 15.6 ? 1.9 : 4.1 - u * 0.5 - (nz(x >> 1, y, s) > 0.7 ? 0.7 : 0)); }
    for (const [x, y, d, k] of st) if (d > 0) boulder(a, x, y, 4, 3, k);
    const G = o.gifts ?? ''; if (G.includes('b')) { a.line(4, 20, 9, 17, BONE, 4, 1, 1); a.box(3, 20, 2, 2, BONE, 4.6); a.box(9, 16, 2, 2, BONE, 4.4); }
    if (G.includes('s')) { a.put(17, 17, M.coal, 4.4); a.box(16, 18, 3, 1, M.coal, 4); a.box(16, 19, 3, 1, M.coal, 3); a.put(17, 20, M.coal, 2.4); }
    if (G.includes('f')) { a.line(13, 15, 17, 9, M.beam, 2.4, 1, 1); a.line(14, 13, 17, 9, M.white, 3.4, 2, 1); }
    return a.done(snow, 2);
  }
  if (o.rite === 'burn') {                                                 // las cenizas, en su redondel de piedras
    const st = ring(12, 16, 9, 4.4, 11, 4);
    for (const [x, y, d, k] of st) if (d <= 0) boulder(a, x, y, 4, 3, k);
    for (let y = 12; y < 21; y++) for (let x = 4; x < 21; x++) { const e = ((x + 0.5 - 12) / 8) ** 2 + ((y + 0.5 - 16.5) / 3.6) ** 2; if (e < 1) a.put(x, y, vnoise(x / 2, y / 1.5, s) > 0.55 ? M.coal : M.stone, 2.2 + vnoise(x / 2, y / 2, 4) * 2.4 - e); }
    for (let j = 0; j < 7; j++) { const hw = [1.5, 1.5, 2.5, 3.2, 3.2, 2.6, 2][j]; for (let i = -4; i < 4; i++) { const u = (i + 0.5) / hw; if (Math.abs(u) <= 1) a.put(12 + i, 9 + j, M.brick, 3.6 - u * 1.4); } } a.box(10, 8, 4, 1, M.brick, 4.6);   // la vasija
    for (const [x, y, d, k] of st) if (d > 0) boulder(a, x, y, 4, 3, k);
    bunch(a, 3, 19, s); bunch(a, 17, 19, s + 1);
    return a.done(snow, 2);
  }
  mound(a, 12, 19, 9, 3.4, 3.2); if (!o.fresh) for (let i = 0; i < 12; i++) a.put(4 + Math.floor(nz(i, s, 3) * 16), 17 + Math.floor(nz(i, s, 5) * 4), M.leaf, 2.6 + (i & 1));
  if (o.beast) {                                                           // la de un unicornio: una piedra clara con la espiral del cuerno tallada, y el cuerno clavado si nadie se lo llevó
    for (let y = 6; y < 19; y++) for (let x = 5; x < 19; x++) { const u = (x + 0.5 - 12) / 6, v = (y + 0.5 - 15) / 8.6; if (Math.abs(u) ** 2.4 + Math.abs(Math.min(0, v)) ** 2.2 > 1) continue; a.put(x, y, M.white, 4 - u * 1.3 - (y - 6) * 0.07 + (vnoise(x / 2.4, y / 2, 5) > 0.7 ? -0.6 : 0)); }
    for (let k = 0; k < 4; k++) a.box(10 + (k & 1), 9 + k * 2, 3, 1, M.stone, 1.6); a.sky(8, 6, 8, 2);
    if (o.horn) for (let k = 0; k < 15; k++) { const X = 18 + Math.round(k * 0.22), t = k & 1 ? M.gold : M.white; a.put(X, 19 - k, t, 4.6); if (k < 9) a.put(X + 1, 19 - k, t, 3); }
    if (o.flowers !== 0) for (const [x, y, q] of [[1, 18, 0], [7, 20, 3], [14, 20, 1]]) bunch(a, x, y, q);
    return a.done(snow, 2);
  }
  if (s % 3 === 0) {                                                       // estela de madera, con techito
    a.box(10, 5, 4, 13, M.wood, 3.2); a.box(10, 5, 1, 13, M.wood, 4.2); a.box(13, 5, 1, 13, M.wood, 2); for (let k = 0; k < 5; k++) { a.box(7 + k, 5 - k, 2, 2, M.beam, 3.8); a.box(15 - k, 5 - k, 2, 2, M.beam, 2.2); } a.box(11, 8, 2, 1, M.beam, 1); a.box(11, 10, 2, 1, M.beam, 1); a.box(11, 12, 2, 1, M.beam, 1); a.sky(7, 1, 10, 6);
  } else {                                                                 // lápida redondeada o piedra parada, cada una con su forma
    const w = s % 3 === 1 ? 5 : 4.3, t0 = s % 3 === 1 ? 5 : 3;
    for (let y = t0; y < 19; y++) for (let x = 5; x < 19; x++) { const lean = s % 3 === 2 ? (19 - y) * 0.07 : 0, u = (x + 0.5 - 12 - lean) / w, h = y < t0 + 4 ? Math.sqrt(Math.max(0, 1 - ((t0 + 4 - y) / 4.6) ** 2)) : 1; if (Math.abs(u) > h) continue; a.put(x, y, y > 14 && vnoise(x / 2, y / 2, 6 + s) > 0.62 ? M.leaf : M.stone, 4 - u * 1.3 - (y - t0) * 0.05 + (vnoise(x / 2.4, y / 2, s) > 0.68 ? -0.7 : 0)); }
    a.sky(7, t0, 10, 2); for (const [y, x, n] of [[9, 10, 4], [11, 9, 6], [13, 10, 4]]) a.box(x, y, n, 1, M.stone, 1.2);
  }
  bunch(a, 5, 19, s); bunch(a, 15, 20, s + 2); if (s % 2) bunch(a, 10, 21, s + 3);
  return a.done(snow, 2);
});
