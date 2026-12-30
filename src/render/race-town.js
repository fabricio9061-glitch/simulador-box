// La torre, la defensa, el taller y el mercado de cada raza (world/race-town.js). A 32 puntos por casilla, con los materiales de cada una: roca y losas los enanos,
// palos, cueros y hueso los orcos, árboles vivos los elfos, tierra derretida y vidrio los aliens. Todo sale del suelo: nada flota.
// Medidas que comparten las cuatro, porque ahí se para alguien de verdad (entity-render.js, drawTown): en la torre, el piso está a FLOOR del pie y la baranda llega
// hasta RAIL; en el mercado, el borde de atrás del mostrador está a DESK. De ahí para arriba se ve al que está atrás.
import { Art, M, ashlar, dye, framed, nz, rubble } from './build-kit.js?v=731';
import { BONE, HIDE, PALE, RED, pole, skull } from './orc-horde.js?v=731';
import { PALE as BARK, clump, curve, lamp, limb, root, tuft } from './elf-grove.js?v=731';
import { CAP, EARTH, GLOW, HULL, SE, SHELL, bubble, shell } from './alien-shell.js?v=731';
import { LOADS, TOWN_COST, civicOf, raceOf } from '../data/race-town.js?v=731';

const PI = Math.PI, W = 128, H = 172, CX = 63, CY = 140, ROCK = M.stone, FRESH = dye('#7fb35a'), DEEP = dye('#4a7a4c'), PINK = dye('#e6a2c0'), GLASS = dye('#4fa8b4'), RUNE = dye('#e8a24a');
export const FLOOR = 62, RAIL = 75, DESK = 13, STAND = 7;
const block = ashlar(6, 9, 31), wall = (a, x, y, u, v, k, r) => rubble(a, x, y, u, v, k, r, 11);
const cache = new Map(), keep = (k, mk) => { let c = cache.get(k); if (!c) { if (cache.size > 200) cache.clear(); cache.set(k, c = mk()); } return c; };
const boulder = (A, cx, cy, r, s = 0) => { for (let y = -r; y <= r; y++) for (let x = -r - 1; x <= r + 1; x++) { const e = Math.hypot(x / (r + 1), y / r) + (nz(x >> 1, y >> 1, s) - 0.5) * 0.16; if (e < 1) A.put(cx + x, cy + y, ROCK, 3.3 - (x + y * 1.5) / r * 0.85 + (nz(x >> 1, y >> 1, s + 3) - 0.5) * 0.7); } };
const plank = (A, x, y, w, h = 3, r = M.wood) => { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) A.put(x + i, y + j, r, (j === 0 ? 4.6 : j === h - 1 ? 1.6 : 3) + (nz((x + i) >> 3, y + j, 4) - 0.5) * 0.7); };
const rungs = (A, x, top, bot, r, t, w = 12, step = 5) => { for (let y = bot; y > top; y -= step) { A.box(x - (w >> 1), y, w, 2, r, t); A.box(x - (w >> 1), y + 2, w, 1, r, t - 2.4); } };
const oval = (A, cx, cy, rx, ry, f) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) { const e = (x / rx) ** 2 + (y / ry) ** 2; if (e <= 1) f(cx + x, cy + y, x / rx, y / ry, e); } };
// Un cuero extendido, con las costuras y el borde caído.
const pelt = (A, x0, y0, w, h, r = HIDE, seam = 11) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const end = h - 1 - (nz((x >> 2), 3, 6) > 0.5 ? 1 : 0); if (y > end) continue; A.roof(x0 + x, y0 + y, r, 3.8 - y / h * 1.3 + (nz(x >> 1, y >> 1, 9) - 0.5) * 0.7 - (x % seam === seam - 1 ? (y % 3 ? 1.6 : -1) : 0) - (y >= end - 1 ? 0.8 : 0)); } };
// Una columna redonda de tierra derretida: half(v) da el medio ancho a cada altura.
const column = (A, cx, foot, top, half) => { const n = foot - top; for (let j = 0; j <= n; j++) { const v = j / n, w = Math.round(half(v)); for (let x = -w; x <= w; x++) A.put(cx + x, foot - j, SHELL, 3.2 - x / (w + 0.5) * 1.5 + (nz(x >> 2, j >> 3, 5) - 0.5) * 0.4 - (j < 3 ? 0.8 : 0)); } };

// ---- torres: el que mira sube por adelante, por el medio, y se para arriba ----
const TOWER = {
  dwarf(A) {
    const foot = CY + 13, deck = CY - FLOOR, hw = y => 17 + (y - deck) / (foot - deck) * 7;
    for (const x of [-22, -8, 6, 20]) for (let y = 0; y < 13; y++) for (let i = 0; i < 8; i++) wall(A, CX + x - 4 + i, deck - 28 + y, x + i, y, 1.7);   // las almenas de atrás, en sombra
    for (let y = deck; y < foot; y++) { const r = hw(y); for (let x = -Math.round(r); x <= r; x++) wall(A, CX + x, y, x + 40, y, 3.2 - x / r * 0.95 - (y > foot - 4 ? 0.7 : 0) - (y < deck + 8 ? 0.8 : 0)); }
    for (const s of [-1, 1]) for (let y = deck + 6; y < foot; y++) for (let i = 0; i < 6; i++) block(A, Math.round(CX + s * hw(y) - (s > 0 ? 5 : 0) + i), y, i, y, s < 0 ? 4 : 2.6);
    for (let x = -23; x <= 23; x++) { for (let y = 0; y < 13; y++) block(A, CX + x, CY - RAIL + y, x + 30, y, 3.6 - x * 0.025); A.box(CX + x, CY - RAIL + 13, 1, 3, ROCK, 1.5); A.box(CX + x, CY - RAIL + 5, 1, 1, M.gold, 3.4 - x * 0.03); }
    for (const x of [-23, 14]) for (let y = 0; y < 9; y++) for (let i = 0; i < 10; i++) block(A, CX + x + i, CY - RAIL - 9 + y, i, y, y ? 3.6 : 4.8);                 // dos almenas adelante; en el medio se asoma el que mira
    for (const [x, y] of [[-13, -34], [11, -22]]) { A.box(CX + x - 1, CY + y - 1, 5, 11, ROCK, 4.4); A.box(CX + x, CY + y, 3, 10, M.dark, 0.8); }
    rungs(A, CX, deck + 8, foot - 4, M.iron, 3.6); for (const x of [-7, 6]) A.box(CX + x, deck + 4, 1, foot - deck - 8, M.iron, 1.6);
  },
  orc(A) {
    const foot = CY + 12, deck = CY - FLOOR;
    for (const s of [-1, 1]) pole(A, CX + s * 17, foot - 4, CX + s * 15, deck - 58, 3);
    pole(A, CX - 20, foot - 8, CX + 18, deck + 14, 2); pole(A, CX + 20, foot - 8, CX - 18, deck + 14, 2);
    for (const s of [-1, 1]) pole(A, CX + s * 26, foot, CX + s * 21, deck - 14, 4);
    for (let y = 0; y < 17; y++) { const r = 16 + y * 0.95; for (let x = -Math.round(r); x <= r; x++) A.roof(CX + x, deck - 70 + y, (x + 40) % 17 < 9 ? HIDE : PALE, 4 - x / r * 0.9 - y * 0.05 + (nz(x >> 1, y >> 1, 4) - 0.5) * 0.7 - (y > 14 ? 1 : 0)); }   // el techo de cueros
    for (let x = -30; x <= 30; x += 6) A.box(CX + x, deck - 53, 2, 4 + (x & 3), HIDE, 2);
    pole(A, CX + 14, deck - 68, CX + 14, deck - 80, 2); pelt(A, CX - 2, deck - 80, 16, 9, RED, 99);
    plank(A, CX - 25, deck, 50, 4, M.log); for (let x = -24; x < 25; x += 7) A.box(CX + x, deck + 4, 4, 3, M.log, 2);
    for (const s of [-1, 1]) { pole(A, CX + s * 22, deck, CX + s * 22, CY - RAIL - 3, 3); } plank(A, CX - 24, CY - RAIL, 48, 3, M.log);
    pelt(A, CX - 21, CY - RAIL + 3, 13, 11); pelt(A, CX + 8, CY - RAIL + 3, 13, 11, PALE); pelt(A, CX - 7, CY - RAIL + 3, 14, 9, HIDE); skull(A, CX - 3, CY - RAIL + 3, 'boar');
    for (const s of [-1, 1]) A.line(CX + s * 8, deck + 6, CX + s * 9, foot, M.log, s < 0 ? 4 : 2.4, 2); rungs(A, CX, deck + 6, foot - 3, M.log, 4, 16, 6);
    for (const [x, y] of [[-26, 2], [21, 2], [-24, -20], [20, -20]]) { A.box(CX + x, CY + y, 5, 3, M.rope, 4); A.box(CX + x, CY + y + 2, 5, 1, M.rope, 1.8); }
  },
  elf(A, g) {
    const k = Math.max(0.2, g), foot = CY + 12, deck = CY - Math.round(FLOOR * k), tall = foot - deck;
    if (g > 0.5) for (const [x, y, rx, ry, r, s] of [[-19, -26, 17, 13, DEEP, 1], [20, -27, 17, 13, DEEP, 2], [0, -46, 26, 15, DEEP, 3], [-13, -57, 20, 13, M.leaf, 4], [14, -58, 19, 12, M.leaf, 5], [0, -67, 16, 9, FRESH, 6]]) clump(A, CX + Math.round(x * k), deck + Math.round(y * k), Math.round(rx * k), Math.round(ry * k), r, s * 9, s > 3 ? PINK : null, 4);
    for (const [a, b] of [[-24, 3], [-12, 7], [13, 7], [25, 2]]) root(A, CX + a * 0.35, foot - 9, CX + a * k, foot + b - 3, 5);
    if (g > 0.5) for (const s of [-1, 1]) limb(A, curve(CX + s * 5, deck + 12, CX + s * 23, deck - 42, s * 7), 6, 2);
    for (const [x, w] of [[-5, 9], [5, 9], [0, 12]]) limb(A, curve(CX + x * 1.5, foot, CX + x, deck + 2, x ? -x * 0.7 : 2), w * k + 2, w * k * 0.8 + 1);
    if (g < 0.95) { tuft(A, CX - 5, deck, 7); tuft(A, CX + 5, deck - 1, 7); return; }
    for (let y = 0; y < 17; y++) { const r = 25 * Math.sqrt(1 - (Math.max(0, y - 3) / 15) ** 2); for (let x = -Math.round(r); x <= r; x++) A.put(CX + x, CY - RAIL + y, BARK, 3.5 - x / 25 * 1.1 - y * 0.06 + (((x + y * 2) % 8 + 8) % 8 < 3 ? -1.3 : ((x - y * 2) % 8 + 8) % 8 < 2 ? 0.9 : 0) - (y > 13 ? 0.8 : 0)); }   // el nido, de varas trenzadas
    for (let x = -26; x <= 26; x++) A.box(CX + x, CY - RAIL - 1 + Math.round(Math.sin(x * 0.7)), 1, 3, x % 9 === 0 ? PINK : M.moss, 4.2);
    for (let y = foot - 5, i = 0; y > deck + 8; y -= 6, i++) { A.box(CX - 8, y, 16, 2, BARK, 5); A.box(CX - 8, y + 2, 16, 1, BARK, 1.2); if (i % 3 === 1) A.box(CX - 9, y - 1, 2, 2, FRESH, 4.6); }   // los nudos por donde sube
    lamp(A, CX - 20, CY - 52, 5); lamp(A, CX + 19, CY - 53, 4); for (const x of [-25, 23]) tuft(A, CX + x, foot + 2);
  },
  alien(A) {
    const foot = CY + 12, deck = CY - FLOOR;
    oval(A, CX, foot - 1, 25, 6, (x, y, u) => A.put(x, y, EARTH, 2.6 - u * 0.8));
    column(A, CX, deck - 40, deck - 46, () => 3);
    for (const s of [-1, 1]) for (let j = 0; j <= 52; j++) { const v = j / 52, x = CX + s * (21 + Math.sin(v * PI) * 5 - v * v * 14); A.box(Math.round(x), deck - j, 3, 1, SHELL, s < 0 ? 4.2 : 2.4); }   // los dos brazos que sostienen el ojo
    shell(A, CX, deck - 52, 17, 0.8, 1, (x, y, X, Y, h, d) => A.put(x, y, h > 0.3 && h < 0.42 ? GLOW : HULL, 2.2 + d * 2.4));
    oval(A, CX, deck - 55, 10, 8, (x, y, u, v, e) => A.put(x, y, e > 0.7 ? SHELL : GLASS, e > 0.7 ? 4.4 - u : e < 0.16 ? 0.6 : u < -0.2 && v < -0.2 && e < 0.5 ? 5 : 3 - u - v * 0.5));   // el ojo de vidrio
    column(A, CX, foot, deck, v => 17 - Math.sin(v * PI * 0.62) * 9 + Math.max(0, v - 0.75) * 34);
    for (let y = foot - 6; y > deck + 12; y -= 6) { oval(A, CX, y, 7, 2, (x, yy, u, v) => A.put(x, yy, GLOW, 4.4 - v)); A.box(CX - 5, y + 3, 11, 1, SHELL, 1.2); }   // peldaños que alumbran
    for (let y = 0; y < 14; y++) { const r = 24 - Math.max(0, y - 8) * 0.9; for (let x = -Math.round(r); x <= r; x++) A.put(CX + x, CY - RAIL + y, y === 4 || y === 5 ? GLOW : SHELL, (y < 2 ? 4.8 : 3.4) - x / r * 1.3 - (y > 11 ? 1 : 0)); }
  },
};
// ---- defensas. n: cuántas veces pueden saltar todavía ----
const GUARD = {
  dwarf(A, n) {
    const foot = CY + 14;
    for (let x = -35; x <= 35; x++) for (let y = 0; y < 13; y++) if (Math.abs(x) > 28 || y > 2) wall(A, CX + x, foot - 26 + y, x + 40, y, 2.1);                             // el muro de atrás
    for (let i = 0; i < n; i++) boulder(A, CX - 20 + i * 14 - (i > 2 ? 21 : 0), foot - 20 - (i > 2 ? 12 : 0), 7, i * 5);                                                // las rocas listas para soltar
    if (!n) for (const x of [-16, 4, 15]) boulder(A, CX + x, foot - 13, 2, x);
    for (const s of [-1, 1]) for (let y = 0; y < 27; y++) for (let i = 0; i < 9; i++) block(A, CX + s * 31 - 4 + i, foot - 28 + y, i, y, (s < 0 ? 3.9 : 3) - (y ? 0 : -0.8));
    for (const s of [-1, 1]) { A.box(CX + s * 31 - 5, foot - 30, 11, 3, ROCK, 4.7); A.box(CX + s * 31, foot - 20, 1, 6, RUNE, 4); }
    for (let i = 0; i < 2; i++) { plank(A, CX - 27, foot - 13 + i * 6, 54, 5, M.log); for (const x of [-18, 0, 17]) A.box(CX + x, foot - 13 + i * 6, 3, 5, M.iron, 2.2); }   // la compuerta de troncos
    A.line(CX + 2, foot - 1, CX - 3, foot - 12, M.beam, 4, 3); A.box(CX - 5, foot - 3, 13, 2, M.iron, 3);
  },
  orc(A, n) {
    const foot = CY + 13; for (let x = -36; x <= 36; x++) for (let y = 0; y < 5; y++) if (nz(x >> 1, y, 4) > 0.2) A.put(CX + x, foot - 4 + y + Math.round((x / 36) ** 2 * -5), M.soil, 3 - y * 0.3);
    for (let i = 0; i < 9; i++) {
      const x = -32 + i * 8, y = foot - 3 - Math.round((x / 36) ** 2 * 6), ok = (i * 4) % 9 / 9 < n / LOADS, h = ok ? 34 + (i * 5) % 7 : 9, lean = x * 0.28;
      for (let j = 0; j < h; j++) { const w = ok && j > h - 9 ? Math.max(1, Math.round((h - j) / 2.4)) : 5, X = Math.round(CX + x + lean * j / 34 - w / 2); for (let q = 0; q < w; q++) A.put(X + q, y - j, M.log, (ok && j > h - 10 ? 5 : 4) - q * 0.6 + (nz(q, j >> 3, i) - 0.5) * 0.8 - (!ok && j > h - 3 ? 1.6 * nz(q, j, 2) : 0)); }
    }
    for (const y of [12, 17]) for (let x = -34; x <= 34; x++) A.box(CX + x, foot - y - Math.round((x / 36) ** 2 * 5) + (y === 12 ? 0 : 1), 1, 2, M.log, y === 12 ? 3.8 : 2.2);
    for (let i = 0; i < 9; i += 2) { const x = -32 + i * 8; A.box(CX + x - 2, foot - 18 - Math.round((x / 36) ** 2 * 5), 5, 8, M.rope, 3.4); A.box(CX + x + 2, foot - 18 - Math.round((x / 36) ** 2 * 5), 1, 8, M.rope, 1.8); }
    skull(A, CX - 3, foot - 21, 'wolf');
  },
  elf(A, n, g) {
    const foot = CY + 13, k = g < 1 ? 0.25 + g * 0.6 : 0.55 + n / LOADS * 0.45;
    for (let i = 0; i < 7; i++) { const x = -30 + i * 10; clump(A, CX + x, foot - 6 - (i % 2) * 3, 9, 6, i % 2 ? DEEP : M.leaf, i * 7 + 3); }
    const many = Math.round(9 * k); for (let i = 0; i < many; i++) {
      const x0 = -35 + ((i * 4) % 9) * 6, x1 = x0 + 17 + (i * 7) % 12, h = (18 + (i * 11) % 15) * k, P = Array.from({ length: 13 }, (_, q) => { const u = q / 12; return [CX + x0 + (x1 - x0) * u, foot - 3 - Math.sin(u * PI) * h]; });
      limb(A, P, 4, 2, i % 3 ? BARK : dye('#7a5a4a')); P.forEach(([x, y], q) => { if (q % 2) { const s = q % 4 === 1 ? -1 : 1; A.line(Math.round(x), Math.round(y) - 1, Math.round(x + s * 2), Math.round(y) - 5, M.white, 4.4); } else if (q % 4 === 0) { A.box(Math.round(x) - 1, Math.round(y) + 1, 3, 2, FRESH, 4.2); } });
    }
    for (let i = 0; i < n * 3 && g >= 1; i++) { const x = CX - 30 + (i * 23) % 61, y = foot - 9 - (i * 13) % 19; A.box(x - 1, y, 4, 2, PINK, 4.4); A.box(x, y - 1, 2, 4, PINK, 3.8); A.box(x, y, 2, 2, M.gold, 5); }
    for (const x of [-37, 35]) tuft(A, CX + x, foot + 1);
  },
  alien(A) {
    const foot = CY + 13; for (let x = -30; x <= 30; x++) { A.box(CX + x, foot - 4, 1, 3, SHELL, 3.8 - (x + 30) / 60); A.box(CX + x, foot - 1, 1, 2, SHELL, 1.4); A.box(CX + x, foot - 5, 1, 1, GLOW, 5); }
    for (const s of [-1, 1]) { oval(A, CX + s * 32, foot - 1, 9, 4, (x, y, u) => A.put(x, y, EARTH, 2.8 - u)); column(A, CX + s * 32, foot - 2, foot - 37, v => 6.5 - v * 3.6); oval(A, CX + s * 32, foot - 41, 6, 6, (x, y, u, v, e) => A.put(x, y, e > 0.72 ? SHELL : GLOW, e > 0.72 ? 3.8 - u : 4.4 - u - v)); for (const j of [12, 22]) A.box(CX + s * 32 - 4, foot - j, 8, 1, GLOW, 4.4); }
  },
};
// ---- talleres: el que trabaja se para adelante, y lo que ya está hecho se ve colgado ----
const hideShield = (A, x, y, r) => oval(A, x, y, r, r + 1, (X, Y, u, v, e) => A.put(X, Y, e > 0.72 ? M.log : e < 0.1 ? BONE : HIDE, (e > 0.72 ? 3.6 : e < 0.1 ? 4.6 : 3.3) - u * 0.8 - v * 0.5));
const SHOP = {
  orc(A) {
    const foot = CY + 12; for (const s of [-1, 1]) pole(A, CX + s * 32, foot - 8, CX + s * 30, foot - 64, 3);
    pole(A, CX - 20, foot - 10, CX - 20, foot - 50, 2); pole(A, CX + 8, foot - 10, CX + 8, foot - 50, 2); pole(A, CX - 23, foot - 47, CX + 11, foot - 47, 2); pole(A, CX - 22, foot - 14, CX + 10, foot - 14, 2);
    for (let y = 0; y < 26; y++) { const r = 10 + Math.abs(Math.sin(y * 0.33)) * 3; for (let x = -Math.round(r); x <= r; x++) A.put(CX - 6 + x, foot - 43 + y, PALE, 3.6 - x * 0.05 + (nz(x >> 1, y >> 1, 8) - 0.5) * 0.8 - (Math.abs(x) > r - 1 ? 1.2 : 0)); } for (const [a, b] of [[-19, 0], [7, 0], [-19, 22], [7, 22], [-19, 11], [7, 11]]) A.line(CX - 6 + (a < 0 ? -11 : 11), foot - 43 + b, CX + a, foot - 43 + b + (b > 11 ? 3 : -2), M.rope, 4);   // el cuero estirado en el bastidor
    for (let y = 0; y < 17; y++) { const r = 34 + y * 0.35; for (let x = -Math.round(r); x <= r; x++) A.roof(CX + x, foot - 72 + y, (x + 60) % 23 < 12 ? HIDE : PALE, 4.2 - x / r * 0.8 - y * 0.06 + (nz(x >> 1, y >> 1, 4) - 0.5) * 0.7 - (y > 14 ? 1 : 0) - ((x + 60) % 23 === 11 ? 1.2 : 0)); }
    for (let x = -38; x <= 38; x += 5) A.box(CX + x, foot - 55, 2, 3 + ((x * 3) & 3), HIDE, 2);
    hideShield(A, CX + 21, foot - 38, 7); A.box(CX + 21, foot - 52, 1, 7, M.rope, 3); hideShield(A, CX + 23, foot - 19, 8);
    for (const s of [-1, 1]) pole(A, CX + s * 36, foot, CX + s * 35, foot - 57, 4);
    for (const x of [-22, 2]) { A.box(CX + x, foot - 9, 5, 10, M.log, 2.6); A.box(CX + x, foot - 9, 2, 10, M.log, 4); } plank(A, CX - 28, foot - 13, 40, 5, M.log); pelt(A, CX - 16, foot - 15, 13, 5, HIDE, 99); A.box(CX - 25, foot - 16, 7, 2, M.beam, 4); A.box(CX - 19, foot - 18, 3, 5, ROCK, 4); A.box(CX + 1, foot - 15, 8, 2, BONE, 4.6);
  },
  elf(A, n, g) {
    const k = Math.max(0.2, g), foot = CY + 12, top = foot - Math.round(62 * k);
    if (g > 0.4) for (const [x, y, rx, ry, r, s] of [[-24, 0, 17, 11, DEEP, 1], [24, 0, 17, 11, DEEP, 2], [0, -6, 21, 11, M.leaf, 3], [-15, -11, 15, 9, M.leaf, 4], [14, -12, 15, 9, FRESH, 5]]) clump(A, CX + Math.round(x * k), top + Math.round(y * k), Math.round(rx * k), Math.round(ry * k), r, s * 11, PINK, 3);
    for (const s of [-1, 1]) { root(A, CX + s * 25, foot - 5, CX + s * 36 * k, foot + 2, 5); limb(A, curve(CX + s * 27, foot, CX + s * 17, top + 3, s * 7), 9 * k + 1, 5 * k + 1); }
    if (g < 0.95) return;
    limb(A, curve(CX - 23, foot - 46, CX + 23, foot - 47, 0), 4, 4); limb(A, curve(CX - 25, foot - 13, CX + 25, foot - 13, 0), 5, 5);
    for (let x = -20; x <= 20; x += 3) for (let y = foot - 44; y < foot - 13; y++) A.put(CX + x, y, M.white, 3.8 - x * 0.03);                                             // la urdimbre
    const rows = Math.round(6 + n * 5); for (let j = 0; j < rows; j++) for (let x = -20; x <= 20; x++) A.put(CX + x, foot - 16 - j, j % 8 < 3 ? FRESH : j % 8 < 5 ? dye('#d8a47c') : M.moss, ((x + (j & 1) * 3 + 60) % 6 < 3 ? 4.2 : 2.6) - x * 0.02);   // lo que ya creció tejido
    for (const [x, r] of [[-31, 7], [30, 8]]) { for (let y = 0; y < 9; y++) for (let i = -r; i <= r; i++) if (Math.abs(i) <= r - (y > 6 ? 1 : 0)) A.put(CX + x + i, foot - 7 + y, M.straw, 3.4 - i / r - ((i + y * 2 + 30) % 5 < 2 ? 1.2 : 0)); A.box(CX + x - r, foot - 8, r * 2 + 1, 2, M.straw, 4.8); }
    lamp(A, CX - 10, foot - 44, 3); lamp(A, CX + 13, foot - 44, 3);
  },
  alien(A) {
    const foot = CY + 12; oval(A, CX, foot - 6, 39, 9, (x, y, u) => A.put(x, y, EARTH, 2.6 - u * 0.7 + (nz(x >> 1, y >> 1, 3) - 0.5) * 0.7));
    bubble(A, CX - 9, foot - 17, 24, 0.95);
    for (let y = -17; y <= 0; y++) for (let x = -9; x <= 9; x++) { const e = y < -8 ? Math.hypot(x, y + 8) : Math.abs(x); if (e < 9.6) A.put(CX - 9 + x, foot - 6 + y, e > 7.4 ? SHELL : e < 5 && y > -7 ? M.fire : M.dark, e > 7.4 ? 4.6 - x * 0.09 : e < 5 && y > -7 ? 4.6 - Math.hypot(x, y) * 0.4 : 1); }   // la boca del horno
    for (const [x, h, r] of [[20, 13, 6], [32, 7, 5], [29, 24, 5]]) { column(A, CX + x, foot - 3, foot - 3 - h, v => 4 - Math.sin(v * PI) * 1.8); oval(A, CX + x, foot - 4 - h - r, r, r, (X, Y, u, v, e) => A.put(X, Y, e > 0.74 ? SHELL : GLASS, e > 0.74 ? 4 - u : u < -0.15 && v < -0.2 ? 5 : 3.2 - u - v * 0.6)); }   // esferas enfriándose
  },
};
// ---- mercados: atrás del mostrador se para el que atiende ----
const desk = (A, top, front, r1, r2, hw = 38) => { const y0 = CY - DESK; for (let y = 0; y < 11; y++) for (let x = -hw; x <= hw; x++) top(CX + x, y0 + y, x, y); for (let y = 11; y < 27; y++) for (let x = -hw + 1; x < hw; x++) front(CX + x, y0 + y, x, y - 11); };
const MARKET = {
  dwarf(A) {
    const y0 = CY - DESK; for (const s of [-1, 1]) for (let y = 0; y < 68; y++) for (let i = 0; i < 8; i++) block(A, CX + s * 38 - 4 + i, y0 - 62 + y, i, y, (s < 0 ? 3.7 : 2.8));
    for (let y = 0; y < 13; y++) { const r = 45 - (12 - y) * 0.6; for (let x = -Math.round(r); x <= r; x++) { if (y < 6) A.roof(CX + x, y0 - 74 + y, M.slate, 4.2 - y * 0.2 - ((x + 60) % 11 === 0 ? 1.4 : 0)); else block(A, CX + x, y0 - 74 + y, x + 60, y, 3.5); } } for (const x of [-26, -9, 8, 25]) A.line(CX + x - 1, y0 - 67, CX + x + 2, y0 - 63, RUNE, 4);
    desk(A, (X, Y, x, y) => A.put(X, Y, ROCK, 4.5 - x * 0.012 - (y > 9 ? -0.4 : 0) + (nz(x >> 3, y >> 2, 3) - 0.5) * 0.5), (X, Y, x, y) => { if (y < 3) A.put(X, Y, ROCK, 1.6); else wall(A, X, Y, x + 50, y, 3 - x * 0.012); });
    for (let x = -30; x <= 30; x += 12) { A.box(CX + x, CY + 6, 5, 5, M.gold, 3.4); A.box(CX + x, CY + 6, 5, 1, M.gold, 4.8); A.box(CX + x + 1, CY + 8, 3, 2, M.dark, 1.2); }
  },
  orc(A) {
    const y0 = CY - DESK; for (const s of [-1, 1]) for (let j = 0; j < 62; j++) A.box(Math.round(CX + s * (38 + Math.sin(j / 62 * PI) * 5)) - 2, y0 + 2 - j, j < 40 ? 5 : 3, 1, BONE, (s < 0 ? 4.4 : 3.4) - (nz(j >> 2, 3, 5) > 0.7 ? 0.7 : 0));   // dos costillas enormes
    for (let y = 0; y < 15; y++) { const r = 41 + Math.sin(y / 15 * PI) * 3; for (let x = -Math.round(r); x <= r; x++) { const sag = Math.round((1 - (x / r) ** 2) * 4); A.roof(CX + x, y0 - 68 + y + sag, (x + 60) % 27 < 14 ? RED : HIDE, 4 - x / r * 0.8 - y * 0.08 + (nz(x >> 1, y >> 1, 4) - 0.5) * 0.7 - ((x + 60) % 27 === 13 ? 1.3 : 0)); } }
    skull(A, CX - 3, y0 - 66, 'bear');
    desk(A, (X, Y, x, y) => A.put(X, Y, (x + 60) % 25 < 13 ? HIDE : PALE, 4 - y * 0.05 + (nz(x >> 1, y >> 1, 6) - 0.5) * 0.7 - ((x + 60) % 25 === 12 ? 1.4 : 0)), (X, Y, x, y) => { const end = 5 + (nz(x >> 2, 2, 7) * 5 | 0); if (y < end) A.put(X, Y, (x + 60) % 25 < 13 ? HIDE : PALE, 3 - y * 0.1); else { const v = (y - 5) % 6; A.put(X, Y, M.log, v === 0 ? 4.4 : v === 5 ? 1.2 : 3 - v * 0.25); } });
  },
  elf(A, g) {
    const y0 = CY - DESK, k = Math.max(0.2, g); if (g > 0.6) for (const [x, y, rx, ry, r, s] of [[-28, -58, 18, 9, DEEP, 1], [28, -58, 18, 9, DEEP, 2], [0, -64, 26, 10, M.leaf, 3], [-17, -69, 15, 8, FRESH, 4], [18, -70, 14, 7, M.leaf, 5]]) clump(A, CX + x, y0 + y, rx, ry, r, s * 13, PINK, 4);
    for (const s of [-1, 1]) limb(A, curve(CX + s * 38, CY + 12, CX + s * 26, y0 - 56 * k, s * 8), 7, 3);
    if (g < 0.95) { for (let x = -36; x <= 36; x += 9) limb(A, [[CX + x, CY + 13], [CX + x * 0.9, CY + 13 - 22 * k]], 4, 2); return; }
    desk(A, (X, Y, x, y) => { if ((x / 39) ** 4 + ((y - 5) / 7) ** 4 < 1.1) A.put(X, Y, BARK, 4.3 - y * 0.05 + (Math.sin(Math.hypot(x * 0.35, (y - 5) * 1.4) * 1.5) > 0.6 ? -1 : 0)); }, (X, Y, x, y) => { if (y < 3) A.put(X, Y, BARK, 2 - (y > 1 ? 0.7 : 0)); });   // una rodaja viva, con sus anillos
    for (const [a, b] of [[-33, -37], [-20, -17], [-7, -11], [8, 5], [21, 25], [33, 37]]) limb(A, curve(CX + a, CY + 1, CX + b, CY + 14, (a > 0 ? -3 : 3)), 6, 3); for (const x of [-36, -13, 14, 36]) tuft(A, CX + x, CY + 15); lamp(A, CX - 22, y0 - 48, 5); lamp(A, CX + 23, y0 - 48, 5);
  },
  alien(A) {
    const y0 = CY - DESK; for (const s of [-1, 1]) for (let j = 0; j < 66; j++) { const v = j / 66; A.box(Math.round(CX + s * (39 - v ** 3 * 14)) - 2, y0 + 4 - j, 4, 1, SHELL, s < 0 ? 4 : 2.6); }
    for (let y = 0; y < 13; y++) { const r = 40 * Math.sqrt(1 - ((12 - y) / 13.5) ** 2); for (let x = -Math.round(r); x <= r; x++) A.put(CX + x, y0 - 72 + y, y > 10 ? GLOW : Math.abs((x + 60) % 20 - 10) < 1 ? SHELL : GLASS, y > 10 ? 4.6 : 3.6 - x / 40 * 1.2 + (x < -8 && x > -20 && y < 7 ? 1.2 : 0)); }
    desk(A, (X, Y, x, y) => { const e = (x / 39) ** 4 + ((y - 5) / 7) ** 4; if (e < 1.1) A.put(X, Y, e > 0.62 ? GLOW : SHELL, e > 0.62 ? 4.4 : 4 - x * 0.015); }, (X, Y, x, y) => { const r = 37 - Math.sin(Math.min(1, y / 12) * PI) * 9; if (Math.abs(x) < r) A.put(X, Y, y === 6 ? GLOW : SHELL, y < 2 ? 1.5 : 3.2 - x / r * 1.4 - (y > 13 ? 0.8 : 0)); });
  },
};
// ---- cómo está de verdad ----
const doneOf = st => { const k = civicOf(st), r = raceOf(st); if (st.kind !== 'work' && st.kind !== 'melt') return 1; if (r === 'elf') return Math.min(0.94, Math.round((st.g ?? 0) * 12) / 12); const C = TOWN_COST[r][k], all = typeof C === 'number' ? C : Object.values(C).reduce((a, b) => a + b, 0); return Math.max(0.08, (st.parts ?? 0) / all * 0.96); };
export function townArt(st) {
  const k = civicOf(st), r = raceOf(st), g = doneOf(st), n = g < 1 ? (k === 'guard' ? 0 : 1) : Math.max(0, Math.min(LOADS, Math.floor(st.n ?? (k === 'guard' ? LOADS : 0))));
  return keep(`${r}|${k}|${g.toFixed(2)}|${k === 'guard' || k === 'shop' ? n : ''}`, () => {
    const A = new Art(W, H); if (k === 'lookout') TOWER[r](A, g); else if (k === 'guard') GUARD[r](A, n, g); else if (k === 'shop') SHOP[r](A, n, g); else MARKET[r](A, g);
    if (g < 1 && r !== 'elf') {                                             // de abajo para arriba; al lado espera lo que todavía no pusieron
      let top = H; for (let i = 0; i < W * H; i++) if (A.r[i]) { top = (i / W) | 0; break; } const foot = CY + 15, cut = foot - (foot - top) * g; for (let y = 0; y < cut; y++) for (let x = 0; x < W; x++) { const e = y + ((x * 7 >> 4) % 4); if (e >= cut && r === 'alien' && A.has(x, e)) A.put(x, e, GLOW, 5); else if (e < cut) A.cut(x, y); }
      if (r === 'dwarf') for (const [x, y] of [[30, 11], [38, 12], [34, 6]]) boulder(A, CX + x, CY + y, 4, x); if (r === 'orc') for (let i = 0; i < 3; i++) plank(A, CX + 24 - i * 2, CY + 12 - i * 3, 20, 3, M.log);
    }
    return A.done(0);
  });
}
const DEMO = { guard: { n: LOADS }, shop: { n: 3 } };
export const townPic = (race, k) => framed(townArt({ kind: k, ...(race === 'alien' ? { alien: true } : { folk: race }), ...DEMO[k] }));

const WIDE = { lookout: 27, guard: 40, shop: 40, market: 42 };
// El dibujo, con su sombra y lo que le está pasando. Devuelve [x del medio, y del pie, tamaño de un punto] para quien se para ahí.
export function drawTownArt(ctx, x, y, t, st, sel, ms, tick) {
  const S = t / 32, y0 = y + 0.35 * t, k = civicOf(st), r = raceOf(st), f = framed(townArt(st), sel), whole = st.kind !== 'work' && st.kind !== 'melt', since = tick - (st.hitAt ?? -1e9), hit = whole && since >= 0 && since < 46, u = since / 46, shake = hit && (r === 'orc' || r === 'elf') ? Math.sin(since * 1.7) * 2.2 * (1 - u) * S : 0;
  ctx.fillStyle = 'rgba(40,46,92,0.24)'; ctx.beginPath(); ctx.ellipse(x + 7 * S, y0 + 10 * S, WIDE[k] * 1.03 * S, (k === 'lookout' ? 9 : 7) * S, 0, 0, PI * 2); ctx.fill();
  ctx.drawImage(f, x - (CX + 1) * S + shake, y0 - (CY + 1) * S, f.width * S, f.height * S);
  if (k === 'guard' && r === 'alien' && whole) {                           // la cortina de luz: más llena cuanta más carga le queda, y un destello cuando salta
    const a = ((st.n ?? 0) / LOADS) * 0.42 + (hit ? 0.5 * (1 - u) : 0); if (a > 0.02) for (let i = -27; i < 27; i += 2) { const w = 0.55 + 0.45 * Math.sin(ms / 420 + i * 0.35); ctx.fillStyle = `rgba(150,255,232,${a * w})`; ctx.fillRect(x + i * S, y0 - 26 * S, 2 * S, 34 * S); }
    if (hit) { const R = (20 + u * 120) * S, G = ctx.createRadialGradient(x, y0, 0, x, y0, R); G.addColorStop(0, `rgba(240,255,250,${0.75 * (1 - u)})`); G.addColorStop(1, 'rgba(150,240,225,0)'); ctx.fillStyle = G; ctx.fillRect(x - R, y0 - R, R * 2, R * 2); }
  }
  if (k === 'guard' && r === 'dwarf' && hit) { const [dx, dy] = st.hitTo ?? [0, 1]; for (let i = 0; i < 3; i++) { const v = Math.min(1, u * (1.25 - i * 0.12)), px = x + (dx * v * 32 + (i - 1) * 9) * S, py = y0 + (dy * v * 32 - Math.abs(Math.sin(v * PI * 3)) * 7 * (1 - v)) * S, q = 6 - i; ctx.fillStyle = 'rgba(40,46,92,0.25)'; ctx.beginPath(); ctx.ellipse(px + S, y0 + (dy * v * 32 + 5) * S, q * S, q * 0.4 * S, 0, 0, PI * 2); ctx.fill(); ctx.fillStyle = '#656a78'; ctx.beginPath(); ctx.arc(px, py, q * S, 0, PI * 2); ctx.fill(); ctx.fillStyle = '#a9abb0'; ctx.beginPath(); ctx.arc(px - S, py - 1.5 * S, (q - 2) * S, 0, PI * 2); ctx.fill(); } }
  if (k === 'shop' && r === 'alien' && whole && tick < (st.busy ?? 0)) { ctx.fillStyle = `rgba(255,190,96,${0.3 + 0.12 * Math.sin(ms / 90)})`; ctx.beginPath(); ctx.ellipse(x - 9 * S, y0 + 3 * S, 17 * S, 10 * S, 0, 0, PI * 2); ctx.fill(); }   // el horno prendido mientras alguien trabaja
  return [x, y0, S];
}
