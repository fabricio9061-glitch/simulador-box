// Casas, talleres y ayuntamiento, en vista de tres cuartos: el frente con luz, el costado en sombra que se va hacia atrás y
// arriba, y el techo con volumen y un alero que da sombra. Las piezas y los materiales están en build-kit.js.
// Medidas que usan otros archivos y no cambian: casas y talleres 64x64, castillo 96x96, el pie en la fila 58 (88 en el castillo).
import { SKEP_MOUTHS } from '../world/commons.js';
import { Art, M, dye, made, nz, thatch, shakes, tiles, rubble, ashlar, plaster, planks, logs, walls, gable, gableEnd, tower, cone, door, win, flowers, sideWin, footing, chimney, crate, barrel, sack, blaze } from './build-kit.js?v=791';
import { vnoise } from './noise.js';

export const CHIMNEY = { 2: [36, 9], 3: [35, 7], '3b': [35, 7] };                        // boca de cada chimenea en el dibujo (para el humo)
export const SMITHY_CHIMNEY = [38, 11], TAVERN_CHIMNEY = [37, 10];
import { rackArt } from './rack.js?v=791';
export const LOOKOUT_AT = { x: 29, foot: 28, rail: 21, base: 61 };                       // en el dibujo de la torre: por dónde sube, el piso, el borde de la baranda y el pie de la escalera
export const STALL_AT = { x: 29, foot: 48, rail: 45 };                                      // en el dibujo del puesto de mercado: dónde se para el que atiende y el borde de atrás del mostrador
const PINK = dye('#e06a94'), LILAC = dye('#a878cc'), RED = dye('#d2404a'), YELLOW = M.gold, GREEN = dye('#5c8450'), BLUE = dye('#4a7494'), HONEY = dye('#e0a030');
const wood = shakes(4, 5, 2), slate = shakes(3, 5, 6), board = planks(4, 5), block = ashlar(5, 8), bricks = ashlar(3, 5, 23);
const log = (a, x, y, u, v, k) => logs(a, x, y, u, v, k), lime = (a, x, y, u, v, k) => plaster(a, x, y, u, v, k);
// Esquina de troncos: las puntas cortadas, una sí y una no.
const butts = (a, x, top, base) => { for (let y = top; y < base - 2; y += 4) { a.box(x, y, 3, 3, M.rope, 3); a.put(x, y, M.rope, 4); a.put(x + 1, y + 1, M.rope, 1.8); a.box(x, y + 2, 3, 1, M.rope, 1.8); } };
const post = (a, x, y0, y1, k = 3) => { a.box(x, y0, 1, y1 - y0, M.beam, k + 0.8); a.box(x + 1, y0, 1, y1 - y0, M.beam, k - 0.8); a.add(x + 2, y0, 1, y1 - y0, -0.6); };
const tie = (a, x0, x1, y, k = 3) => { a.box(x0, y, x1 - x0, 1, M.beam, k + 0.8); a.box(x0, y + 1, x1 - x0, 1, M.beam, k - 0.8); a.add(x0, y + 2, x1 - x0, 1, -0.6); };
const sideTie = (a, g, y, k = 1.4) => { for (let i = 0; i < g.dx; i++) a.box(g.fx1 + i, Math.round(y + (i + 0.5) * g.dy / g.dx), 1, 2, M.beam, k); };
function firewood(a, g, n = 4) { for (let r = 0; r < 3; r++) for (let k = 0; k < n - r; k++) { const i = k * 3 + r, x = g.fx1 + 1 + i, y = g.base - 4 - r * 3 + Math.round(g.dy * i / g.dx); a.box(x, y, 3, 3, M.bark, 2); a.put(x + 1, y + 1, M.rope, 3.6); a.put(x, y, M.bark, 3.4); a.put(x + 1, y, M.bark, 3.6); a.put(x + 2, y + 2, M.bark, 0.8); } }

const HOUSE = {
  // 1 choza: barro encalado sobre postes, con el entramado a la vista donde se cayó el revoque, y techo grueso de paja.
  1(a) {
    const g = { fx0: 7, fx1: 43, top: 37, base: 58, dx: 12, dy: -5, H: 21, ov: 4, eave: 3 };
    const mud = (b, x, y, u, v, k, side) => { const bare = vnoise(u / 4 + (side ? 9 : 0), v / 3, 19) > 0.78; if (bare) b.put(x, y, M.soil, (Math.floor(u) % 3 === 0 ? 2 : 3.6) - (side ? 1 : 0) - (Math.floor(v) % 3 === 0 ? 0.8 : 0)); else plaster(b, x, y, u, v, k); };
    walls(a, g, mud); gableEnd(a, g, (b, x, y, u, v, k) => plaster(b, x, y, u, v, k));
    footing(a, g, 2);
    post(a, 7, 37, 57); post(a, 41, 37, 57, 2.4); post(a, 53, 33, 52, 1.2);
    door(a, 18, 45, 58, 8, M.beam, { k: 3 }); win(a, 31, 44, 6, 5);
    for (let j = 0; j < 7; j++) for (let i = 0; i < 3; i++) a.put(38 + i, 43 + j, M.wood, i === 2 ? 1.6 : 3 - (j % 3 === 2 ? 0.8 : 0));   // el postigo abierto
    firewood(a, g);
    const { ry } = gable(a, g, thatch, M.straw, { rag: 3, thick: 3, sag: 2 });
    for (let i = 4; i < 42; i += 7) { const x = 9 + i, y = ry + Math.round(Math.sin((i + 2) / 44 * Math.PI) * 2); a.line(x, y - 1, x + 2, y + 2, M.beam, 2); a.line(x + 2, y - 1, x, y + 2, M.beam, 3); }   // las varas cruzadas que sujetan la cumbrera
  },
  // 2 casa de troncos: puntas a la vista en las esquinas, techo de tejuelas, postigos verdes y flores en la ventana.
  2(a) {
    const g = { fx0: 7, fx1: 43, top: 37, base: 58, dx: 12, dy: -5, H: 18 };
    walls(a, g, log); gableEnd(a, g, (b, x, y, u, v, k) => board(b, x, y, u, v, k, M.wood));
    footing(a, g, 2);
    butts(a, 5, 38, 58); butts(a, 41, 38, 58);
    door(a, 18, 44, 58, 8, M.wood, { k: 2.8 }); win(a, 31, 43, 7, 6, { shut: GREEN, box: [RED, YELLOW, PINK] }); win(a, 11, 44, 3, 4);
    sideWin(a, g, 4, 42);
    barrel(a, 47, 46, 7, 10);
    gable(a, g, wood, M.shingle, { sag: 1 });
    chimney(a, 36, 9, 5, 12, M.brick);
  },
  // 3 casa de piedra: planta baja de piedra, entramado blanco arriba, tejas de barro y puerta en arco.
  3(a) {
    const g = { fx0: 7, fx1: 43, top: 33, base: 58, dx: 12, dy: -5, H: 18 };
    walls(a, g, (b, x, y, u, v, k, side) => (v < 11 ? plaster(b, x, y, u, v, k + 0.4, M.white) : rubble(b, x, y, u + (side ? 40 : 0), v, k)));
    gableEnd(a, g, (b, x, y, u, v, k) => plaster(b, x, y, u, v, k + 0.4, M.white));
    footing(a, g, 2);
    for (const x of [7, 16, 25, 34, 41]) post(a, x, 33, 43, x > 40 ? 2.4 : 3);
    tie(a, 7, 43, 43); sideTie(a, g, 43); sideTie(a, g, 33);
    for (let k = 0; k < 7; k++) { a.put(9 + k, 42 - k, M.beam, 2.6); a.put(40 - k, 42 - k, M.beam, 2.6); }   // riostras
    win(a, 27, 37, 5, 4); win(a, 18, 37, 5, 4);
    door(a, 19, 47, 58, 9, M.wood, { arch: true, k: 2.8 });
    for (let i = -2; i < 11; i++) { const h = i < 0 || i > 8 ? 0 : i < 2 || i > 6 ? 2 : 3; a.box(19 + i, 46 - h, 1, 1 + (i < 0 || i > 8 ? 11 : h > 2 ? 0 : 0), M.stone, 4.4 - (i & 1) * 0.9); if (h > 2) a.box(19 + i, 44, 1, 2, M.beam, 1); }   // el arco
    win(a, 33, 48, 6, 5, { shut: BLUE, box: [RED, M.white] }); win(a, 10, 48, 4, 5);
    sideWin(a, g, 4, 36, 5, 4); sideWin(a, g, 4, 47);
    gable(a, g, tiles, M.tile, { sag: 0 });
    chimney(a, 35, 7, 5, 13);
  },
  // 3b casa de ladrillo: las paredes enteras de ladrillo cocido, con las esquinas y los dinteles de piedra clara, y techo de tejuelas.
  '3b'(a) {
    const g = { fx0: 7, fx1: 43, top: 33, base: 58, dx: 12, dy: -5, H: 18 }, face = (b, x, y, u, v, k) => bricks(b, x, y, u, v, k, M.brick);
    walls(a, g, face); gableEnd(a, g, face);
    footing(a, g, 2);
    for (let y = 33; y < 56; y += 4) for (const [x, s] of [[7, 0], [40, 1]]) { const w = (y >> 2) % 2 ? 3 : 2; a.box(s ? 43 - w : x, y, w, 3, M.stone, 3.8 - s * 0.6); a.box(s ? 43 - w : x, y + 3, w, 1, M.stone, 2.2); }   // las esquinas trabadas
    a.box(9, 44, 31, 1, M.brick, 4.4); a.box(9, 45, 31, 1, M.brick, 1.6);     // la hilada que separa los dos pisos
    win(a, 27, 37, 5, 4); win(a, 15, 37, 5, 4); for (const x of [26, 14]) a.box(x, 35, 7, 1, M.stone, 4);
    door(a, 19, 47, 58, 9, M.wood, { arch: true, k: 2.8 });
    for (let i = -1; i < 10; i++) a.box(19 + i, 46 - (i < 0 || i > 8 ? 0 : i < 2 || i > 6 ? 2 : 3), 1, 2, M.stone, 4.2 - (i & 1) * 0.9);   // el arco
    win(a, 33, 48, 5, 5, { shut: GREEN, box: [YELLOW, M.white] }); win(a, 11, 48, 4, 5);
    sideWin(a, g, 4, 36, 5, 4); sideWin(a, g, 4, 47);
    gable(a, g, wood, M.shingle, { sag: 0 });
    chimney(a, 35, 7, 5, 13, M.brick);
  },
};
export const houseArt = level => { const a = new Art(64, 64); (HOUSE[level] ?? HOUSE[1])(a); return a; };   // sin terminar: ruins.js la rompe o la quema antes de pasarla a dibujo
export const houseFrame = (level, snow = 0) => made(`H|${level}|${snow}`, () => houseArt(level).done(snow, parseInt(level, 10)));

// Escudo y paño con el color de la aldea.
function shield(a, x, y, r) { [8, 8, 8, 8, 7, 6, 4, 2].forEach((w, j) => { const l = x + ((8 - w) >> 1); a.box(l - 1, y + j, w + 2, 1, M.iron, j ? 1.6 : 3.6); for (let i = 0; i < w; i++) a.put(l + i, y + j, r, 4 - i / 7 * 2 - j * 0.1); }); a.box(x + 3, y + 1, 2, 5, M.gold, 3.4); a.box(x + 2, y + 2, 4, 1, M.gold, 4); }
function banner(a, x, y, w, h, r) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const m = Math.abs(i - (w - 1) / 2); if (j >= h - 3 && m < j - h + 3.5) continue; a.put(x + i, y + j, r, (i === 0 ? 4 : i === w - 1 ? 1.8 : 3.2 + (vnoise(i / 1.6, j / 5, 5) - 0.5) * 2) - (j < 1 ? 1 : 0)); } a.box(x + (w >> 1) - 1, y + 3, 2, 4, M.gold, 3.6); a.box(x + (w >> 1) - 2, y + 4, 4, 1, M.gold, 4.2); }
function garden(a, x0, y0, cols) {                                             // cantero al costado, que sigue el sesgo de la casa
  for (let i = 0; i < 14; i++) for (let j = 0; j < 5; j++) { const x = x0 + i + (j >> 1), y = y0 - Math.round(i * 0.38) + j; a.put(x, y, M.soil, 2.4 + (nz(i, j, 7) - 0.5) * 1.6 - (j === 4 ? 0.9 : 0)); }
  for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) {
    const x = x0 + 1 + i * 3 + j * 2, y = y0 + 1 - Math.round(i * 1.1) + j * 2;
    a.box(x, y - 1, 3, 2, M.leaf, 2); a.box(x, y - 2, 2, 1, M.leaf, 3.6); a.put(x + 1, y - 1, M.leaf, 3.4); a.put(x + (i & 1), y - 3, cols[(i + j * 2) % cols.length], 4); a.put(x + 2, y - 2, cols[(i + j + 1) % cols.length], 3);
  }
  for (let k = 0; k < 15; k += 2) { const x = x0 + 1 + k, y = y0 + 4 - Math.round(k * 0.38); a.box(x, y - 2, 1, 3, M.wood, k % 4 ? 2.4 : 3.4); a.put(x + 1, y - 1, M.wood, 3); }
}
function skep(a, mx, by) {                                                    // colmena de paja: rollos cosidos
  [3, 5, 7, 7, 9, 9, 9, 9, 9, 9, 9].forEach((w, j) => { for (let i = 0; i < w; i++) { const u = (i + 0.5) / w; a.put(mx - (w >> 1) + i, by - 11 + j, M.straw, (u < 0.2 ? 3.6 : u < 0.45 ? 4.6 : u < 0.75 ? 3.4 : 2.2) - (j % 2 ? 0.9 : 0)); } });
  a.box(mx - 1, by - 12, 3, 1, M.straw, 2); a.box(mx - 1, by - 2, 3, 2, M.dark, 1); a.put(mx, by - 3, M.dark, 1);
}
const DRAW = {
  // Almacén: galpón rojo con el hastial al frente, portón doble con cruces y un altillo con heno.
  storage(a) {
    const g = { fx0: 12, fx1: 42, top: 37, base: 58, dx: 13, dy: -6 }, H = 15, mx = 27;
    walls(a, g, (b, x, y, u, v, k, side) => board(b, x, y, u, v, k + (side ? 0.3 : -0.1), M.red));
    a.poly([[12, 37], [mx, 22], [42, 37]], (x, y) => board(a, x, y, x - 12, y, 3.2 - (x - 12) / 60, M.red));
    footing(a, g, 2);
    for (const [x, t] of [[12, 4], [40, 3]]) a.box(x, 37, 2, 21, M.white, t); a.box(12, 37, 30, 2, M.white, 3.8); a.add(12, 39, 30, 1, -0.9);
    a.box(16, 41, 24, 1, M.iron, 1.6);
    for (const x0 of [18, 28]) {                                                // las hojas del portón
      for (let y = 42; y < 58; y++) for (let i = 0; i < 10; i++) { const rim = i === 0 || i === 9 || y === 42 || y === 57 || y === 50, X = Math.abs(i - 0.5 - ((y - 42) % 8) * 1.14) < 0.8; a.put(x0 + i, y, rim || X ? M.white : M.red, rim ? (i === 9 ? 2.6 : 3.8) : X ? 3.2 : 1.6 + (i % 3 ? 0.5 : 0)); }
    }
    a.box(27, 48, 1, 3, M.iron, 3); a.box(28, 48, 1, 3, M.iron, 2);
    a.box(22, 26, 10, 9, M.white, 3.8); a.box(23, 27, 8, 7, M.dark, 1.4); for (let i = 0; i < 8; i++) { const h = 2 + Math.round(vnoise(i / 2, 2, 3) * 2); for (let j = 0; j < h; j++) a.put(23 + i, 33 - j, M.straw, j === h - 1 ? 4.4 : 3 - (i & 1)); }
    // el faldón derecho a la vista y los tapacantos del frente
    const p = [mx, 21], e = [44, 39];
    for (let x = 42; x < 55; x++) { const o = Math.round((x - 42) * -6 / 13); a.add(x, 38 + o, 1, 3, -0.9); }
    a.poly([p, [p[0] + 13, p[1] - 6], [e[0] + 13, e[1] - 6], e], (x, y) => { const v = ((x - p[0]) * 6 / 13 + (y - p[1])) / 1.35, u = x - v; wood(a, x, y, u, v * 1.15, 3.2 - v * 0.05 - (u - 20) * 0.02, M.tar); });
    for (let i = 0; i <= 13; i++) { const o = Math.round(i * -6 / 13); a.roof(mx + i, 20 + o, M.tar, 4.6); a.put(44 + i, 39 + o, M.tar, 0.8); a.put(43 + i, 38 + o, M.tar, 1.4); }
    a.line(11, 38, 26, 21, M.white, 4.4, 2, 1); a.line(27, 21, 43, 38, M.white, 3.2, 2, 1); for (let i = 0; i < 15; i++) { a.add(13 + i, 37 - i + 2, 1, 2, i > 13 ? 0 : -0.5); }
    a.box(26, 21, 2, 3, M.beam, 2.4); a.box(27, 24, 1, 2, M.rope, 3);           // la viga y la soga de la polea
    crate(a, 0, 50, 9, 8, 3); crate(a, 1, 43, 7, 7, 3); sack(a, 2, 33); barrel(a, 47, 46, 6, 10);
    for (let j = 0; j < 7; j++) for (let i = 0; i < 8; i++) a.put(54 + i, 48 + j, M.straw, (i < 1 || j < 1 ? 4.4 : 3) - (i % 3 === 2 ? 0.8 : 0) - (j > 5 ? 1 : 0)); a.box(56, 48, 1, 7, M.beam, 3); a.box(60, 48, 1, 7, M.beam, 2.4);   // el fardo
  },
  // Granero: alto sobre patas de piedra con sombrero (no suben los ratones ni la humedad), escalerita y techo de paja.
  granary(a) {
    const leg = (x, y, k) => { for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) a.put(x + 1 + i, y + 2 + j, M.stone, k + 1 - i * 0.7 - (j > 5 ? 0.6 : 0)); a.box(x - 1, y, 8, 1, M.stone, k + 1.2); a.box(x - 1, y + 1, 8, 1, M.stone, k - 1); };
    leg(49, 46, 1.4); leg(36, 49, 1.6); a.box(12, 50, 30, 3, M.dark, 1);
    const g = { fx0: 9, fx1: 41, top: 33, base: 49, dx: 12, dy: -5, H: 16, ov: 4, eave: 3 };
    walls(a, g, (b, x, y, u, v, k) => board(b, x, y, u, v, k)); gableEnd(a, g, (b, x, y, u, v, k) => board(b, x, y, u, v, k));
    tie(a, 8, 42, 49); sideTie(a, g, 49); post(a, 9, 33, 49); post(a, 39, 33, 49, 2.4);
    for (const x of [10, 23, 35]) leg(x, 51, 3);
    door(a, 21, 39, 49, 8, M.beam, { step: false });
    for (let k = 0; k < 3; k++) { const w = 8 + k * 2; a.box(25 - w / 2, 51 + k * 3, w, 1, M.wood, 4.2); a.box(25 - w / 2, 52 + k * 3, w, 1, M.wood, 2); }
    for (const x0 of [12, 33]) { a.box(x0 - 1, 39, 6, 6, M.beam, 3); for (let j = 0; j < 4; j++) a.box(x0, 40 + j, 4, 1, j % 2 ? M.dark : M.wood, j % 2 ? 1 : 3); }
    const { ry } = gable(a, g, thatch, M.straw, { rag: 3, thick: 3, sag: 1 });
    for (let i = 3; i < 38; i += 7) { a.line(11 + i, ry, 13 + i, ry + 3, M.beam, 2); a.line(13 + i, ry, 11 + i, ry + 3, M.beam, 3); }
    sack(a, 0, 51); sack(a, 4, 47, M.rope);
    for (const [x, fr] of [[44, RED], [53, M.leaf]]) { for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) if (j || (i && i < 5)) a.put(x + 1 + i, 50 + j, fr, 3 + (nz(i, j, x) - 0.4) * 3); for (let j = 0; j < 5; j++) for (let i = 0; i < 8; i++) if (j < 4 || (i && i < 7)) a.put(x + i, 53 + j, M.rope, (j ? 2.4 : 4) + ((i + j) % 2 ? 0.6 : -0.4) - i * 0.15); }   // canastas
  },
  // Cuartel: galpón de troncos con techo de pizarra, portón con herrajes, escudos y estandarte del color de la aldea.
  barracks(a, color) {
    const r = dye(color), g = { fx0: 6, fx1: 46, top: 37, base: 58, dx: 11, dy: -5, H: 17 };
    walls(a, g, log); gableEnd(a, g, (b, x, y, u, v, k) => board(b, x, y, u, v, k, M.beam)); footing(a, g, 2);
    butts(a, 4, 38, 58); butts(a, 44, 38, 58);
    door(a, 21, 45, 58, 6, M.beam, { k: 2.9 }); door(a, 27, 45, 58, 6, M.beam, { k: 2.5 }); a.box(26, 45, 1, 13, M.beam, 0.6);
    a.line(8, 41, 18, 52, M.wood, 3.6); a.line(18, 41, 8, 52, M.wood, 2.6); a.box(7, 40, 2, 2, M.iron, 5); a.box(18, 40, 2, 2, M.iron, 5);
    shield(a, 9, 42, r); shield(a, 36, 42, r);
    sideWin(a, g, 4, 42, 4, 4);
    gable(a, g, slate, M.slate, { sag: 0 });
    a.box(1, 14, 1, 45, M.beam, 4); a.box(2, 14, 1, 45, M.beam, 2); a.box(0, 12, 4, 2, M.gold, 3.4); a.put(0, 12, M.gold, 5); a.box(1, 16, 10, 1, M.beam, 3);
    banner(a, 3, 17, 7, 15, r);
    a.box(49, 46, 1, 12, M.beam, 3); a.box(57, 43, 1, 12, M.beam, 2); a.line(49, 49, 57, 46, M.beam, 4);
    for (const [x, y] of [[50, 40], [53, 38], [56, 36]]) { a.line(x, y, x - 1, y + 18, M.wood, 3.4); a.box(x, y - 3, 1, 3, M.iron, 5); a.put(x - 1, y - 1, M.iron, 3); }   // las lanzas
  },
  // Herrería: taller de piedra abierto al frente, con la fragua encendida, el yunque, la tina y la chimenea grande.
  smithy(a) {
    const g = { fx0: 7, fx1: 43, top: 36, base: 58, dx: 12, dy: -5, H: 15 };
    walls(a, g, (b, x, y, u, v, k, side) => rubble(b, x, y, u + (side ? 40 : 0), v, k)); gableEnd(a, g, (b, x, y, u, v, k) => rubble(b, x, y, u + 40, v, k)); footing(a, g, 2);
    for (let y = 41; y < 58; y++) for (let x = 10; x < 29; x++) { const d = Math.hypot(x - 16, (y - 52) * 1.1); a.put(x, y, d < 9 ? M.brick : M.dark, d < 7 ? 1.4 : d < 9 ? 0.6 : 1); }
    for (let y = 42; y < 48; y++) { const w = 4 + (y - 42); a.box(16 - w, y, w * 2, 1, M.iron, y === 47 ? 0.8 : 1.6); a.put(16 - w, y, M.iron, 3); }   // la campana
    for (let y = 50; y < 58; y++) for (let x = 11; x < 22; x++) a.put(x, y, M.brick, 3.4 - (x - 11) * 0.12 - ((y & 1) || (x + (y & 2)) % 4 === 0 ? 0.9 : 0));   // el hogar de ladrillo
    a.box(12, 48, 9, 3, M.fire, 1.4); a.box(13, 48, 7, 2, M.fire, 3); a.box(15, 47, 3, 2, M.fire, 4.6);
    a.box(24, 44, 1, 6, M.beam, 3); a.box(23, 44, 3, 2, M.iron, 3.6); a.line(27, 44, 26, 50, M.iron, 2.6);   // martillo y tenaza colgados
    tie(a, 8, 31, 39, 3.2); post(a, 29, 41, 58, 2.8);
    a.box(26, 55, 7, 4, M.bark, 2.6); a.box(26, 55, 7, 1, M.bark, 4.2); a.box(32, 55, 1, 4, M.bark, 1); a.box(27, 53, 5, 2, M.iron, 1.4); a.box(24, 50, 10, 2, M.iron, 3); a.box(24, 50, 10, 1, M.iron, 5); a.box(33, 51, 1, 1, M.iron, 1); a.put(23, 50, M.iron, 4);   // el yunque
    win(a, 35, 41, 5, 5); barrel(a, 36, 50, 7, 9, true); sideWin(a, g, 4, 41);
    gable(a, g, slate, M.tar, { sag: 0 });
    chimney(a, 38, 11, 7, 16, M.stone, true);
    for (let j = 0; j < 6; j++) for (let i = 0; i < 13 - j * 2; i++) a.put(47 + j + i, 57 - j, M.coal, 2 + (nz(i >> 1, j, 6) - 0.4) * 3 + (j > 3 ? 0.8 : 0) - i * 0.1);   // el carbón
  },
  // Casa de sanación: revoque ocre con vigas, tejuelas verdes con musgo, cartel con la cruz y hierbas secándose.
  healer(a) {
    const g = { fx0: 7, fx1: 43, top: 36, base: 58, dx: 12, dy: -5, H: 18 };
    walls(a, g, lime); gableEnd(a, g, lime); footing(a, g, 2);
    post(a, 7, 36, 57); post(a, 41, 36, 57, 2.4); post(a, 18, 36, 46); post(a, 30, 36, 46); tie(a, 7, 43, 46); sideTie(a, g, 46); sideTie(a, g, 36);
    for (let k = 0; k < 8; k++) { a.put(33 + k, 48 + k, M.beam, 2.6); a.put(16 - k, 48 + k, M.beam, 2.6); }
    door(a, 21, 49, 58, 8, GREEN); win(a, 11, 40, 5, 4, { box: [LILAC, M.white] }); win(a, 34, 40, 5, 4, { box: [LILAC, M.white] });
    a.box(21, 40, 9, 7, M.beam, 2); a.box(22, 41, 7, 5, M.white, 4); a.box(25, 41, 1, 5, RED, 3); a.box(23, 43, 5, 1, RED, 3);
    sideWin(a, g, 4, 41);
    for (const [x, r] of [[18, M.leaf], [32, LILAC]]) { a.box(x, 39, 1, 2, M.rope, 2); a.box(x - 1, 41, 3, 3, r, 3); a.put(x - 1, 41, r, 4.4); a.put(x + 1, 43, r, 1.6); a.put(x, 44, r, 2); }
    gable(a, g, wood, M.moss, { sag: 1 });
    for (const [x, y, w] of [[14, 30, 4], [27, 25, 5], [35, 32, 4], [44, 27, 3], [20, 21, 3]]) { a.box(x, y, w, 1, M.leaf, 4); a.box(x + 1, y - 1, w - 2, 1, M.leaf, 5); a.box(x + 1, y + 1, w - 1, 1, M.leaf, 2); }
    garden(a, 46, 56, [LILAC, YELLOW, M.white, PINK]);
  },
  // Colmenar: alero de tablas abierto al frente con tres colmenas de paja en un estante; abajo, la miel y el ahumador.
  apiary(a) {
    const g = { fx0: 8, fx1: 46, top: 31, base: 58, dx: 11, dy: -5, H: 11, eave: 1 };
    walls(a, g, (b, x, y, u, v, k, side) => board(b, x, y, u, v, side ? k : k - 2.2, M.wood)); gableEnd(a, g, (b, x, y, u, v, k) => board(b, x, y, u, v, k)); footing(a, g, 1);
    a.box(10, 55, 34, 3, M.soil, 1.8); post(a, 8, 31, 58, 3.4); post(a, 44, 31, 58, 3);
    a.box(10, 47, 34, 1, M.wood, 4.4); a.box(10, 48, 34, 1, M.wood, 3); a.box(10, 49, 34, 2, M.dark, 0.6);
    for (const x of [15, 38]) { a.box(x, 49, 1, 9, M.beam, 3.6); a.box(x + 1, 49, 1, 9, M.beam, 1.6); }
    for (const [mx] of SKEP_MOUTHS) skep(a, mx, 47);
    for (let j = 0; j < 7; j++) for (let i = 0; i < 6; i++) if ((j && j < 6) || (i && i < 5)) a.put(20 + i, 51 + j, M.tile, 4 - i * 0.55); a.box(21, 51, 4, 1, HONEY, 4); a.box(22, 52, 1, 3, HONEY, 4);   // el tarro que chorrea
    for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) a.put(29 + i, 53 + j, M.iron, 4 - i * 0.9); a.box(30, 52, 2, 1, M.iron, 2); a.box(33, 54, 3, 3, M.beam, 3);   // el ahumador
    gable(a, g, wood, M.shingle, { sag: 0 });
    for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) a.put(i, 52 + j, M.bark, j ? 3.4 - i * 0.35 - (i % 3 === 2 ? 0.6 : 0) : 4.4);   // el tocón con el sombrero
    a.box(0, 51, 8, 1, M.straw, 4); a.box(0, 52, 8, 1, M.straw, 2); for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) a.put(2 + i, 48 + j, M.straw, 4.6 - i * 0.6 - (j > 1 ? 1.6 : 0));
    garden(a, 47, 58, [LILAC, YELLOW, M.white, PINK, HONEY]);
  },
  // Taberna: piedra abajo, entramado blanco arriba, tejas, el cartel con el jarro colgado y barricas al costado.
  tavern(a) {
    const g = { fx0: 6, fx1: 44, top: 30, base: 58, dx: 12, dy: -5, H: 17 };
    walls(a, g, (b, x, y, u, v, k, side) => (v < 13 ? plaster(b, x, y, u, v, k + 0.4, M.white) : rubble(b, x, y, u + (side ? 40 : 9), v, k)));
    gableEnd(a, g, (b, x, y, u, v, k) => plaster(b, x, y, u, v, k + 0.4, M.white)); footing(a, g, 2);
    for (const x of [6, 18, 30, 42]) post(a, x, 30, 42, x > 40 ? 2.4 : 3); tie(a, 6, 44, 42); sideTie(a, g, 42); sideTie(a, g, 30);
    a.line(20, 41, 29, 33, M.beam, 3); a.line(20, 33, 29, 41, M.beam, 2.4);
    win(a, 10, 34, 5, 5); win(a, 34, 34, 5, 5); sideWin(a, g, 4, 34, 4, 4);
    door(a, 21, 46, 58, 8, dye('#96502e')); a.box(31, 45, 2, 1, M.iron, 2); a.box(31, 46, 2, 3, M.glass, 4.4); a.box(31, 49, 2, 1, M.iron, 2); a.add(30, 46, 1, 4, 1); a.add(33, 46, 1, 4, 1);
    for (const x of [10, 35]) win(a, x, 47, 6, 5, { box: [RED, PINK] });
    sideWin(a, g, 6, 46, 4, 5);
    gable(a, g, tiles, M.tile, { sag: 1 });
    chimney(a, 37, 10, 5, 13);
    a.box(0, 35, 7, 1, M.iron, 2.4); a.put(1, 36, M.iron, 3); a.put(5, 36, M.iron, 3); a.box(0, 37, 7, 9, M.beam, 2); a.box(1, 38, 5, 7, M.wood, 3.6);
    a.box(2, 40, 3, 4, HONEY, 3.6); a.box(2, 40, 1, 4, HONEY, 5); a.box(1, 39, 4, 1, M.white, 5); a.box(5, 41, 1, 2, HONEY, 2);
    barrel(a, 47, 47, 7, 10); barrel(a, 54, 50, 7, 9);
  },
  // Prensa de aceite: planta baja de piedra con techo de tejas y, adelante, la muela con su canaleta, las tinajas y las canastas de aceitunas.
  press(a) {
    const OIL = dye('#b8ac34'), OLIVE = dye('#7c8a3c'), g = { fx0: 6, fx1: 42, top: 36, base: 55, dx: 13, dy: -5, H: 17 };
    walls(a, g, (b, x, y, u, v, k, side) => rubble(b, x, y, u + (side ? 40 : 3), v, k + 0.2, M.sand)); gableEnd(a, g, (b, x, y, u, v, k) => plaster(b, x, y, u, v, k + 0.4, M.white)); footing(a, g, 2);
    door(a, 10, 43, 55, 8, OLIVE); win(a, 32, 42, 5, 5, { shut: OLIVE }); sideWin(a, g, 4, 42, 4, 5);
    gable(a, g, tiles, M.tile, { sag: 1 });
    for (let y = 47; y <= 58; y++) for (let x = 20; x <= 36; x++) { const u = (x + 0.5 - 28.5) / 8.5, top = Math.hypot(u, (y + 0.5 - 50.5) / 3.4) < 1, side = Math.abs(u) < 1 && y >= 50.5 && y < 54.5 + Math.sqrt(1 - u * u) * 3.4; if (top) { const d = Math.hypot(u, (y + 0.5 - 50.5) / 3.4); a.put(x, y, d > 0.78 ? M.stone : d > 0.55 ? OIL : M.stone, d > 0.78 ? 4.6 : d > 0.55 ? 3.4 : 2.8); } else if (side) a.put(x, y, M.stone, 3.6 - u * 1.6 - (y > 56 ? 0.8 : 0) - (nz(x >> 1, y >> 1, 8) < 0.3 ? 0.7 : 0)); }   // la pileta redonda
    for (let y = 39; y <= 51; y++) for (let x = 24; x <= 32; x++) { const d = Math.hypot((x + 0.5 - 28.5) / 4.4, (y + 0.5 - 45.5) / 6.2); if (d < 1) a.put(x, y, M.stone, 4.4 - d * 1.2 - (x - 24) * 0.22 - (d < 0.24 ? 2.4 : 0)); }   // la muela parada
    a.box(18, 45, 11, 1, M.beam, 3.6); a.box(18, 46, 11, 1, M.beam, 1.8);
    for (const [x, y] of [[44, 48], [51, 50]]) { [4, 6, 7, 7, 7, 6, 5, 4].forEach((w, j) => { const l = x + ((7 - w) >> 1); for (let i = 0; i < w; i++) a.put(l + i, y + 1 + j, M.brick, 4.2 - i / w * 2.6 - (j > 6 ? 0.6 : 0)); }); a.box(x + 1, y, 5, 1, M.brick, 4.6); a.box(x + 2, y + 1, 3, 1, OIL, 4.2); }   // tinajas
    for (let j = 0; j < 5; j++) for (let i = 0; i < 9; i++) if (j < 4 || (i && i < 8)) a.put(i, 53 + j, M.rope, (j ? 2.4 : 4) + ((i + j) % 2 ? 0.6 : -0.4) - i * 0.12); for (let i = 1; i < 8; i++) for (let j = 0; j < 3; j++) if (j || (i > 1 && i < 7)) a.put(i, 50 + j, OLIVE, 3 + (nz(i, j, 4) - 0.4) * 3.4);
  },
  // Torre de vigía: cuatro troncos que se cierran hacia arriba, cruzados con riostras, la escalera al frente y, a tres hombres de alto, el piso con
  // baranda y techo de paja. El que mira se dibuja entre la baranda y el techo (LOOKOUT_AT, entity-render.js).
  rack: rackArt,                                                           // el secadero (rack.js)
  lookout(a, color) {
    const L = LOOKOUT_AT, back = (x0, y0, x1, y1, k) => { a.line(x0, y0, x1, y1, M.log, k, 2, 1); };
    back(26, 56, 28, 28, 1.6); back(47, 56, 45, 28, 1.4); a.line(27, 50, 45, 36, M.beam, 1.4); a.line(46, 50, 28, 36, M.beam, 1.2); a.box(27, 43, 19, 1, M.beam, 1.2);   // las patas de atrás, en sombra
    const leg = (x0, x1, k) => { for (let y = 28; y < 61; y++) { const x = Math.round(x0 + (x1 - x0) * (60 - y) / 32), g = (nz(x0, y >> 2, 4) - 0.5) * 0.8; a.put(x, y, M.log, k + 1.2 + g); a.put(x + 1, y, M.log, k + g); a.put(x + 2, y, M.log, k - 1.2 + g); } };
    a.line(18, 56, 40, 42, M.wood, 3, 1, 2); a.line(40, 56, 20, 42, M.wood, 2.4, 1, 2); a.line(20, 41, 39, 30, M.wood, 3, 1, 2); a.line(39, 41, 21, 30, M.wood, 2.4, 1, 2);
    leg(16, 20, 3); leg(41, 38, 2.4); a.box(17, 41, 25, 2, M.log, 3.2); a.box(17, 43, 25, 1, M.log, 1.4);
    for (const [x, y] of [[17, 41], [40, 41]]) { a.box(x, y - 1, 4, 4, M.rope, 3); a.box(x, y + 1, 4, 1, M.rope, 1.8); }   // las ataduras de soga
    for (const x of [15, 40]) for (let k = 0; k < 6; k++) a.put(x + k, 60 + (k % 2), M.stone, 3.6 - k * 0.3);   // piedras que calzan las patas
    for (let y = 30; y < 61; y++) { a.put(L.x - 4, y, M.wood, 4.4); a.put(L.x - 3, y, M.wood, 2.4); a.put(L.x + 3, y, M.wood, 4); a.put(L.x + 4, y, M.wood, 2); if (y % 4 === 2) { a.box(L.x - 3, y, 7, 1, M.wood, 4.6); a.box(L.x - 3, y + 1, 7, 1, M.beam, 1.4); } }   // la escalera
    // el piso, con su costado, y lo de atrás de la caseta
    a.poly([[13, 28], [44, 28], [50, 24], [19, 24]], (x, y) => a.put(x, y, M.wood, 2 - ((x + y) % 5 === 0 ? 0.8 : 0)));
    a.box(19, 19, 31, 1, M.wood, 2); for (const x of [24, 31, 38, 45]) a.box(x, 19, 1, 5, M.wood, 1.6);
    for (const x of [19, 48]) { a.box(x, 9, 1, 16, M.beam, 2.4); a.box(x + 1, 9, 1, 16, M.beam, 1.2); }
    a.box(13, 28, 31, 2, M.wood, 4); a.box(13, 30, 31, 1, M.wood, 1.6); for (let x = 15; x < 44; x += 5) a.box(x, 28, 1, 2, M.wood, 2.2);
    for (let i = 0; i < 6; i++) a.box(44 + i, 28 - Math.round(i * 4 / 6), 1, 2, M.wood, 2.2);
    // la baranda del frente, con el paño del color del pueblo
    for (const x of [13, 42]) { a.box(x, 10, 1, 19, M.log, 4); a.box(x + 1, 10, 1, 19, M.log, 2.2); }
    a.box(13, L.rail, 31, 1, M.wood, 4.6); a.box(13, L.rail + 1, 31, 1, M.wood, 2.2); for (let x = 16; x < 42; x += 3) a.box(x, L.rail + 2, 1, 28 - L.rail - 2, M.wood, x % 2 ? 3.4 : 2.6);
    for (let i = 0; i < 6; i++) a.put(44 + i, L.rail - Math.round(i * 4 / 6), M.wood, 3);
    banner(a, 34, L.rail + 1, 7, 10, dye(color));
    // techo de paja a dos aguas, con el alero gastado
    const eave = 11, top = 1;
    a.poly([[42, eave], [53, eave - 4], [45, top - 1], [36, top + 1]], (x, y) => a.roof(x, y, M.straw, 2 - ((x + y * 2) % 5 === 0 ? 0.7 : 0)));
    a.poly([[10, eave], [46, eave], [39, top], [18, top]], (x, y) => a.roof(x, y, M.straw, 4 - (x - 10) / 30 - ((y + 1) % 4 === 0 ? 1 : 0) + (nz(x >> 1, y, 3) - 0.5) * 0.9));
    for (let x = 10; x < 47; x++) if (nz(x, 2, 8) > 0.35) a.put(x, eave, M.straw, nz(x, 3, 8) > 0.6 ? 2 : 1.2); a.box(18, 0, 22, 1, M.straw, 4.8);
    for (let x = 20; x < 40; x += 6) { a.line(x, 0, x + 2, 3, M.beam, 2); a.line(x + 2, 0, x, 3, M.beam, 3); }
  },
  // Puesto de mercado: un mostrador de tablas con un paño del color del pueblo, cuatro postes y un toldo a rayas con flecos. El que atiende se dibuja
  // entre el fondo y el mostrador (STALL_AT), y lo que ofrece va encima (stallWares, yard.js).
  market(a, color) {
    const R = dye(color), wave = x => (x % 6 < 1 || x % 6 > 4 ? 0 : 1);
    // atrás: los postes y un tablón bajo, en sombra
    for (const x of [18, 53]) { a.box(x, 18, 1, 33, M.beam, 2); a.box(x + 1, 18, 1, 33, M.beam, 1); }
    for (let y = 40; y < 50; y++) for (let x = 20; x < 53; x++) a.put(x, y, M.wood, (y === 40 ? 3 : y % 4 === 0 ? 0.8 : 1.8) + (nz(x >> 2, y >> 2, 5) - 0.5) * 0.6);
    crate(a, 48, 47, 9, 8, 3); sack(a, 54, 49);
    // el mostrador
    a.poly([[8, 49], [43, 49], [48, 44], [13, 44]], (x, y) => a.put(x, y, M.wood, 4.2 - (y === 46 ? 0.8 : 0) + (nz(x >> 3, y, 3) - 0.5) * 0.7));
    a.poly([[43, 49], [48, 44], [48, 53], [43, 59]], (x, y) => a.put(x, y, M.wood, 1.6 - ((x - 43) % 2 ? 0.5 : 0)));
    for (let y = 49; y < 59; y++) for (let x = 8; x < 44; x++) a.put(x, y, M.wood, (y === 49 ? 4.8 : y === 50 ? 1.8 : 3.2) - ((x - 8) % 5 === 4 ? 1.2 : 0) + (nz((x - 8) / 5 | 0, 2, 6) - 0.5) * 0.9 - (y > 56 ? 0.7 : 0));
    for (let x = 15; x < 37; x++) { const end = 55 + wave(x); for (let y = 49; y <= end; y++) a.put(x, y, y === end - 1 ? M.cloth : R, (y === 49 ? 4.6 : 3.2) - (y - 49) * 0.12 + (vnoise(x / 2.2, y / 6, 12) - 0.5) * 1.5); }   // el paño
    // los postes de adelante
    for (const x of [8, 42]) { a.box(x, 25, 1, 34, M.log, 4.2); a.box(x + 1, 25, 1, 34, M.log, 2.2); }
    // el toldo: cae hacia adelante, con el costado en sombra
    a.poly([[46, 26], [59, 21], [53, 11]], (x, y) => a.roof(x, y, ((x + y) >> 2) % 2 ? M.cloth : R, 1.6));
    a.poly([[4, 26], [47, 26], [54, 11], [15, 11]], (x, y) => { const v = (y - 11) / 15, u = x - (15 - v * 11), k = Math.floor(u / (39 + v * 4) * 8); a.roof(x, y, k % 2 ? M.cloth : R, 4.4 - v * 0.9 - (y === 11 ? -0.4 : 0) + (vnoise(x / 3, y / 5, 8) - 0.5) * 1.1); });
    for (let x = 4; x < 47; x++) { const k = Math.floor((x - 4) / 43 * 8), s = (x - 4) / 43 * 8 - k, h = s < 0.18 || s > 0.82 ? 1 : 3; for (let j = 0; j < h; j++) a.put(x, 27 + j, k % 2 ? M.cloth : R, 2.8 - j * 0.5); }   // los flecos
    a.box(15, 10, 39, 1, M.wood, 4.4);
    a.add(9, 30, 36, 2, -0.8);
  },
  // Molino: torre redonda encalada, capota de tejuelas y cuatro aspas de lona sobre enrejado, que giran.
  mill(a, color, f) {
    sack(a, 4, 51); sack(a, 10, 50, M.rope); sack(a, 46, 51);
    tower(a, 31, 28, 58, 9.5, 12.5, 3, rubble, M.sand);
    for (let x = 18; x <= 43; x++) { const u = (x + 0.5 - 31) / 13; if (Math.abs(u) < 1) { const y = Math.round(58 + Math.sqrt(1 - u * u) * 3), t = 3.6 - u * 1.6 + (nz(x >> 2, 1, 5) - 0.5) * 1.4; a.put(x, y, M.stone, t + 0.6); a.put(x, y + 1, M.stone, t - 0.7); } }
    door(a, 28, 47, 60, 6, M.wood, { arch: true, step: false, k: 2.8 }); a.box(27, 45, 8, 1, M.sand, 4.6); a.box(26, 46, 10, 1, M.sand, 3.4);
    win(a, 30, 37, 3, 4); a.box(22, 41, 2, 4, M.beam, 1); a.box(22, 42, 1, 2, M.glass, 3);
    cone(a, 31, 12, 28, 12.5, 3, wood, M.shingle, 0.6); a.box(30, 9, 2, 4, M.beam, 3); a.box(29, 8, 4, 2, M.wood, 4); a.put(32, 9, M.wood, 2);
    const hx = 30, hy = 22, q0 = Math.PI / 4 + f * Math.PI / 8;
    for (let b = 0; b < 4; b++) {
      const q = q0 + b * Math.PI / 2, c = Math.cos(q), s = Math.sin(q), sun = 3.5 - s * 0.5 - c * 0.4;
      for (let r = 5; r <= 20; r += 0.5) for (let w = 0; w <= 5; w += 0.5) { const bar = w < 0.6, slat = Math.floor(r) % 5 === 0 || r > 19.4; a.put(Math.round(hx + c * r - s * w), Math.round(hy + s * r + c * w), bar || slat ? M.wood : M.cloth, bar ? 1.8 : slat ? 2.8 : sun + (w > 3.4 ? -0.8 : 0) + (r % 5 < 1.6 ? -0.5 : 0.2)); }
      a.line(hx, hy, hx + c * 5, hy + s * 5, M.beam, 2);
    }
    a.box(hx - 2, hy - 2, 4, 4, M.beam, 1.6); a.box(hx - 1, hy - 1, 2, 2, M.wood, 3); a.put(hx - 1, hy - 1, M.wood, 5);
  },
};
export const buildingArt = (kind, color = '#d23a4a') => { const a = new Art(64, 64); DRAW[kind]?.(a, color, 0); return a; };
export const buildingFrame = (kind, color = '#d23a4a', f = 0, snow = 0) => made(`B|${kind}|${kind === 'barracks' || kind === 'lookout' || kind === 'market' ? color : ''}|${kind === 'mill' || kind === 'rack' ? f : 0}|${snow}`, () => { const a = new Art(64, 64); DRAW[kind]?.(a, color, f); return a.done(snow, kind.length); });

// ---- ayuntamiento (96x96): castillo con torre del homenaje, muralla con almenas, portón y dos torres redondas ----
function merlons(a, x0, x1, y, step, w, h, k = 3.6) {                          // almenas gastadas, con su cara de arriba y su costado
  for (let x = x0; x + w <= x1 + 1; x += step) { const d = nz(x, y, 6) < 0.3 ? 1 : 0; for (let j = d; j < h; j++) for (let i = 0; i < w; i++) a.put(x + i, y - h + j, M.stone, j === d ? k + 1.3 : i === w - 1 ? k - 1.3 : k + (nz(x, i + j, 8) - 0.5) * 0.8); a.sky(x, y - h + d, w); }
}
export const hallFrame = (color = '#e0843a', snow = 0) => made(`HALL|${color}|${snow}`, () => hallArt(color).done(snow, 9));
export function hallArt(color = '#e0843a') {
  const a = new Art(96, 96), r = dye(color), stone = (b, x, y, u, v, k, side) => block(b, x, y, u + (side ? 70 : 0), v, k);
  // la torre del homenaje, atrás
  walls(a, { fx0: 32, fx1: 62, top: 24, base: 62, dx: 10, dy: -4 }, stone);
  const AP = [52, 7];
  a.poly([[33, 24], [62, 24], AP], (x, y) => tiles(a, x, y, x, y - 7, 3.9 - (x - 33) / 30, M.tile));
  a.poly([[62, 24], [71, 20], AP], (x, y) => tiles(a, x, y, x + 1, y + (x - 62) * 0.44 - 7, 1.7, M.tile));
  a.line(62, 23, 52, 7, M.tile, 4.4); a.line(33, 23, 51, 7, M.tile, 4.6);
  for (let i = 9; i >= 0; i -= 4) { const y = 24 - Math.round(4 * i / 10); a.box(62 + i - 1, y - 4, 2, 5, M.stone, 2); a.put(62 + i - 1, y - 4, M.stone, 3.4); }
  merlons(a, 32, 62, 26, 6, 4, 6); a.box(32, 26, 30, 1, M.stone, 4.4); a.add(32, 27, 30, 2, -1);
  a.box(51, 0, 1, 9, M.beam, 3); a.put(51, 0, M.gold, 4);                       // el mástil (la bandera flamea aparte: flags.js)
  for (const x of [37, 53]) { win(a, x, 33, 4, 7); a.box(x, 32, 4, 1, M.beam, 1); a.box(x - 1, 31, 6, 1, M.stone, 4.6); }
  banner(a, 44, 30, 6, 16, r);
  // la muralla del frente, con su camino de ronda
  const cw = { fx0: 14, fx1: 82, top: 58, base: 88, dx: 10, dy: -4 };
  a.add(32, 52, 40, 6, -1); walls(a, cw, stone);
  a.poly([[14, 58], [82, 58], [90, 54], [22, 54]], (x, y) => { if (!(x >= 32 && x < 72 && y < 57)) a.put(x, y, M.stone, 2.4); });
  merlons(a, 23, 83, 58, 7, 5, 5); a.box(14, 58, 68, 1, M.stone, 4.6); a.add(14, 59, 68, 2, -0.8);
  for (const x of [29, 67, 72]) a.box(x, 78, 1, 5, M.dark, 1);
  footing(a, cw, 2);
  // el portón, en su propia torre
  walls(a, { fx0: 36, fx1: 60, top: 48, base: 88, dx: 5, dy: -2, k: 3.8 }, stone);
  merlons(a, 36, 60, 48, 7, 5, 5, 3.9); a.box(36, 48, 24, 1, M.stone, 5); a.add(36, 49, 24, 2, -0.9);
  for (const x of [41, 52]) win(a, x, 53, 2, 3);
  for (let y = 62; y < 89; y++) for (let x = 38; x < 58; x++) {                // el arco: dovelas, y la puerta de tablones con herrajes
    const d = y < 69 ? Math.hypot(x + 0.5 - 48, (69 - y - 0.5) * 1.1) : Math.abs(x + 0.5 - 48); if (d > 9) continue;
    if (d > 7) { const q = y < 69 ? Math.floor(Math.atan2(69 - y, x + 0.5 - 48) * 3.2) : (y >> 2) + 20; a.put(x, y, M.stone, (q & 1 ? 4.4 : 3.5) - (d < 7.6 ? 1.6 : 0)); continue; }
    const n = Math.floor((x - 41) / 3), iron = y === 72 || y === 81; a.put(x, y, iron ? M.iron : M.wood, iron ? ((x - 41) % 3 === 1 ? 4 : 1.6) : 2.7 + (nz(n, 1, 3) - 0.5) - ((x - 41) % 3 === 0 ? 1.1 : 0) - (y < 66 ? 1.2 : y < 70 ? 0.6 : 0) - (y > 85 ? 0.6 : 0));
  }
  a.box(48, 63, 1, 25, M.dark, 0.6); for (const x of [46, 50]) { a.box(x, 76, 1, 2, M.gold, 3.6); }
  a.box(39, 88, 18, 1, M.stone, 4.4); a.box(39, 89, 18, 1, M.stone, 2);
  for (const x of [27, 65]) { a.box(x - 1, 61, 8, 1, M.beam, 3); banner(a, x, 62, 6, 15, r); }
  // las torres redondas
  for (const tx of [14, 82]) {
    tower(a, tx, 42, 88, 9.5, 10, 2.5, block, M.stone);
    a.box(tx - 1, 54, 3, 5, M.beam, 1); a.box(tx, 55, 1, 3, M.glass, 4); a.box(tx - 2, 53, 5, 1, M.stone, 5); a.box(tx, 69, 1, 6, M.dark, 1);
    cone(a, tx, 19, 44, 12, 3, tiles, M.tile);
    a.box(tx, 15, 1, 6, M.beam, 3);                                            // el mástil del banderín (flamea aparte)
  }
  // hiedra que trepa por la torre y la muralla
  for (const [x0, y0, h, s] of [[5, 90, 26, 3], [75, 88, 15, 8]]) for (let j = 0; j < h; j++) { const w = 1 + (1 - j / h) * 5; for (let i = 0; i < w; i++) { const x = Math.round(x0 + i + Math.sin(j / 4 + s) * 1.6), y = y0 - j; if (a.has(x, y) && nz(x, y, s) < 0.8) a.put(x, y, M.leaf, 2.4 + (nz(x >> 1, y >> 1, s) - 0.5) * 3 - i * 0.25); } }
  return a;
}
