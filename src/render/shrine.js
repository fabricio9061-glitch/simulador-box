// El altar donde se juntan a rezar (world/worship.js): piedras apiladas que crecen carga por carga, después una mesa de piedra con su figura, y al final un templo chico y abierto.
// Cada raza con lo suyo: la gente y los neandertales, piedra de campo y paja; los enanos, sillares y pizarra; los orcos, troncos y cuero; los elfos, piedra con musgo y hojas; los aliens, metal y vidrio.
// La tela y la vela llevan el color de lo que cuida su dios. Hasta la figura va con el punto fino de la gente, como las tumbas; el templo, con el de los edificios.
import { MEAT_GOODS } from '../data/meats.js';
import { Art, M, dye, made, nz, boulder, thatch, shakes, tiles } from './build-kit.js?v=882';
import { vnoise } from './noise.js';

export const GOD_COLOR = { you: '#f2c94c', storm: '#5a86c8', harvest: '#d8a83a', hunt: '#7a9a4a', sea: '#3f9aa8', war: '#b83a3a', death: '#7a6a9a', birth: '#e08a9a', love: '#d85a84', forge: '#d8703a', heal: '#5aa870', trick: '#a060b0', night: '#4a4a96', wise: '#4a7ab0', sky: '#8ab8e0' };
const HIDE = dye('#9a6a44'), slate = shakes(3, 5, 4), reeds = shakes(3, 4, 9);
const KIT = { human: { st: M.stone, wood: M.beam, roof: thatch, r: M.straw }, neander: { st: M.stone, wood: M.log, roof: thatch, r: M.straw }, dwarf: { st: M.stone, wood: M.iron, roof: slate, r: M.slate }, orc: { st: M.cobble, wood: M.log, roof: reeds, r: HIDE }, elf: { st: M.moss, wood: M.bark, roof: reeds, r: M.leaf }, alien: { st: M.iron, wood: M.iron, roof: tiles, r: dye('#6ab8b0') } };
// La mesa: una losa sobre piedras. y: dónde apoya.
const slabAt = (a, x, y, w, st) => { for (let j = 0; j < 5; j++) for (let i = 0; i < w; i++) if (!((j === 0 || j === 4) && (i === 0 || i === w - 1))) a.put(x + i, y + j, st, (j < 2 ? 4.4 : 2.6) - i / w * 0.9 + (vnoise((x + i) / 3, j, 7) > 0.65 ? -0.5 : 0)); a.sky(x, y, w, 2); };
const candle = (a, x, y, f) => { a.box(x, y - 4, 2, 4, M.white, 3.6); a.put(x + 1, y - 2, M.white, 2.4); a.put(x, y - 5 - (f & 1), M.fire, 4.6); a.put(x, y - 5, M.fire, 3.6); a.put(x + 1, y - 5, M.fire, 3); };
<<<<<<< HEAD
const DISH = { bread: M.wood, meat: dye('#b8473c'), ...Object.fromEntries(Object.entries(MEAT_GOODS).map(([k, g]) => [k, dye(g.color)])), fish: M.slate, berries: dye('#8a3a6a'), honey: M.gold, milk: M.white, egg: M.white };
=======
const DISH = { bread: M.wood, meat: dye('#b8473c'), fish: M.slate, berries: dye('#8a3a6a'), honey: M.gold, milk: M.white, egg: M.white, gold: M.gold, pot: dye('#a8623c'), hide: dye('#a5744a'), obsidian: dye('#54407c'), iron: dye('#b0785a'), wool: M.white, feather: M.white, uhorn: M.white };
const BLOOM = [dye('#e05a6a'), M.white, M.gold, dye('#b07ae0')];
>>>>>>> origin/main
// La figura: un poste tallado con cara y su paño. No es un animal: es alguien. Para vos, una estrella dorada con sus rayos.
function figure(a, cx, y, K, C, you) {
  if (you) {                                                              // un sol: redondo y con rayos alrededor, sobre su pie
    for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) { const d = Math.hypot(i, j), q = Math.atan2(j, i) / Math.PI * 6, ray = Math.abs(q - Math.round(q)) < 0.24; if (d < 5.4 || (d > 6.4 && d < 9.4 && ray)) a.put(cx + i, y - 23 + j, M.gold, d < 5.4 ? 4.3 - (i + j) * 0.18 : 3.4 - (i + j) * 0.05); }
    a.box(cx - 2, y - 24, 1, 2, M.gold, 1); a.box(cx + 2, y - 24, 1, 2, M.gold, 1); a.box(cx - 1, y - 20, 3, 1, M.gold, 1.4); a.box(cx - 2, y - 13, 5, 13, K.wood, 3); a.box(cx - 2, y - 13, 1, 13, K.wood, 4); a.box(cx - 4, y - 3, 9, 3, K.wood, 2.6); return;
  }
  for (let j = 0; j < 28; j++) { const hw = j < 3 ? 3 + j * 0.8 : j < 12 ? 5 : j < 14 ? 4 : 6; for (let i = Math.ceil(-hw); i < hw; i++) a.put(cx + i, y - 28 + j, K.wood, 3.9 - (i + hw) / hw * 0.9 + (nz(cx + i, j >> 2, 4) > 0.8 ? -0.5 : 0)); }
  a.box(cx - 4, y - 23, 3, 1, K.wood, 1); a.box(cx + 1, y - 23, 3, 1, K.wood, 1); a.box(cx - 3, y - 22, 1, 2, M.white, 4); a.box(cx + 2, y - 22, 1, 2, M.white, 4); a.box(cx - 1, y - 22, 2, 4, K.wood, 4.8); a.box(cx + 1, y - 22, 1, 4, K.wood, 2); a.box(cx - 2, y - 17, 4, 1, K.wood, 0.8);
  for (let j = 0; j < 10; j++) for (let i = -6; i < 6; i++) if (!(j === 9 && i & 1)) a.put(cx + i, y - 13 + j, C, 4 - (i + 6) * 0.14 + Math.sin(i * 1.4) * 0.5); a.box(cx - 6, y - 14, 12, 1, M.gold, 4); a.sky(cx - 4, y - 28, 8, 2);
}
// o: { lv, parts, god: 'you' o de qué se ocupa, race, gifts: [clases], broke }. 64x72, apoyado en y = 68. f: la llama (0 o 1).
export const altarFrame = (o, f = 0, snow = 0) => { const n = Math.round(o.parts * 9), G = o.gifts.slice(0, 5); return made(`ALTAR|${o.lv}|${n}|${o.god}|${o.race}|${G}|${o.broke ? 1 : 0}|${f}|${snow}`, () => {
  const a = new Art(64, 72), K = KIT[o.race] ?? KIT.human, C = dye(GOD_COLOR[o.god] ?? '#c8a050'), Y = 68;
  const S = [[14, 7, 13, 8], [38, 7, 13, 8], [26, 6, 13, 7], [20, 13, 13, 8], [33, 13, 12, 8], [7, 4, 9, 6], [49, 4, 9, 6], [16, 19, 16, 7], [31, 19, 17, 7]], m = o.lv ? 9 : n;
  S.slice(0, m).forEach(([x, up, w, h], i) => boulder(a, x, Y - up, w, h, i * 3 + 1, 0, i === 4 ? M.cobble : K.st));   // las piedras, una encima de otra
  if (!o.lv && o.broke) for (const [x, y] of [[3, 3], [54, 2], [24, 1]]) boulder(a, x, Y - y, 6, 4, x, 0, K.st);
  if (o.lv) {
    slabAt(a, 11, Y - 25, 42, K.st); if (o.lv > 1 || n > 4) figure(a, 32, Y - 25, K, C, o.god === 'you');
    for (let i = 0; i < 10; i++) for (let j = 0; j < 7 - (i & 1); j++) a.put(o.lv > 1 ? 27 + i : 27 + i, Y - 24 + j, C, 4 - j * 0.2 - i * 0.1);
    candle(a, 14, Y - 24, f); candle(a, 48, Y - 24, f + 1);
    G.forEach((k, i) => { const x = [20, 41, 24, 38, 17][i], y = Y - 25 + (i > 2 ? 1 : 0), D = DISH[k] ?? M.leaf; if (k === 'flowers') { a.box(x, y - 1, 5, 2, M.leaf, 3); for (let j = 0; j < 4; j++) { a.box(x + j + (j > 1 ? 1 : 0), y - 3 - (j & 1), 1, 2, M.leaf, 2.6); a.box(x - 1 + j * 2, y - 4 - (j & 1), 2, 2, BLOOM[(j + i) % 4], 4.2); } return; } a.box(x - 1, y, 7, 1, M.wood, 2.4); a.box(x, y - 2, 5, 2, D, 3.4); a.box(x + 1, y - 3, 3, 1, D, 4.4); });
    for (const [x, k] of [[8, 0], [53, 1], [44, 2]]) { a.box(x, Y - 1, 3, 2, M.leaf, 2.6); a.put(x + 1, Y - 2, k === 1 ? M.white : C, 4.4); a.put(x + 2, Y - 1, M.gold, 4); }
  }
  return a.done(snow, 2);
}); };
// El templo: gradas, cuatro postes, techo a dos aguas y, adentro, la figura. 52x56 con el punto de los edificios, apoyado en y = 53.
export const templeFrame = (o, f = 0, snow = 0) => made(`TEMPLO|${o.god}|${o.race}|${o.gifts.length ? 1 : 0}|${f}|${snow}`, () => {
  const a = new Art(52, 56), K = KIT[o.race] ?? KIT.human, C = dye(GOD_COLOR[o.god] ?? '#c8a050'), Y = 53;
  for (const [x, y, w, k] of [[4, Y - 4, 44, 3.2], [7, Y - 8, 38, 3.6]]) { for (let j = 0; j < 4; j++) for (let i = 0; i < w; i++) a.put(x + i, y + j, K.st, (j === 0 ? k + 1.1 : k - 0.9) - i / w * 0.7 - (nz((x + i) >> 3, y, 3) > 0.6 ? 0.5 : 0) - ((x + i) % 8 === 0 && j ? 1 : 0)); a.sky(x, y, w); }
  a.box(10, 22, 32, Y - 30, M.dark, 1.4); for (let y = 22; y < Y - 8; y++) for (let x = 10; x < 42; x++) if (vnoise(x / 4, y / 3, 6) > 0.62) a.put(x, y, M.dark, 2.1);   // la sombra de adentro
  a.box(22, Y - 14, 9, 6, K.st, 3); a.box(22, Y - 14, 9, 1, K.st, 4.4);     // la mesa y la figura
  if (o.god === 'you') { for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const d = Math.hypot(i, j), q = Math.atan2(j, i) / Math.PI * 4; if (d < 3.6 || (d > 4.4 && d < 6.3 && Math.abs(q - Math.round(q)) < 0.3)) a.put(26 + i, 30 + j, M.gold, d < 3.6 ? 4.4 - (i + j) * 0.2 : 3.2); } a.box(25, 34, 3, 5, K.wood, 3); }
  else { a.box(24, 26, 5, 13, K.wood, 3.6); a.box(24, 26, 1, 13, K.wood, 4.6); a.box(28, 26, 1, 13, K.wood, 2.4); a.put(25, 29, M.white, 4); a.put(27, 29, M.white, 4); a.box(25, 31, 3, 1, K.wood, 1); a.box(23, 33, 7, 5, C, 3.6); a.box(23, 33, 7, 1, M.gold, 4); }
  for (const [x, k] of [[19, 0], [32, 1]]) { a.box(x, Y - 12, 2, 4, M.white, 3.4); a.put(x, Y - 13 - ((f + k) & 1), M.fire, 4.6); a.put(x + 1, Y - 13, M.fire, 3.4); }
  if (o.gifts.length) { a.box(15, Y - 10, 4, 2, M.wood, 3); a.box(16, Y - 11, 2, 1, M.gold, 4); a.box(34, Y - 10, 4, 2, M.wood, 3); a.box(35, Y - 11, 2, 1, dye('#b8473c'), 4); }
  for (const x of [8, 40]) { a.box(x, 20, 4, Y - 28, K.wood, 3.2); a.box(x, 20, 1, Y - 28, K.wood, 4.4); a.box(x + 3, 20, 1, Y - 28, K.wood, 1.8); a.box(x - 1, Y - 10, 6, 2, K.st, 3.8); }
  for (const x of [14, 35]) for (let j = 0; j < 9; j++) for (let i = 0; i < 4; i++) if (!(j === 8 && i & 1)) a.put(x + i, 22 + j, C, 4 - i * 0.4);   // los paños
  for (let y = 3; y < 23; y++) { const hw = 3 + (y - 3) * 1.12; for (let x = Math.ceil(26 - hw); x < 26 + hw; x++) K.roof(a, x, y, x - 4, y - 3, x < 26 ? 3.7 : 2.7, K.r); }   // el frente del techo, a dos aguas
  for (let k = 0; k < 20; k++) { const hw = 3 + k * 1.12; for (const s of [-1, 1]) a.box(Math.round(26 + s * hw) - 1, 3 + k, 2, 2, K.wood, s < 0 ? 4 : 2.6); } a.box(4, 22, 44, 2, K.wood, 2.4); a.box(4, 22, 44, 1, K.wood, 3.8);
  a.box(23, 11, 6, 6, C, 3.8); a.box(23, 11, 6, 1, C, 5); a.box(24, 13, 4, 2, M.gold, 4.4); a.box(25, 0, 2, 4, M.gold, 4);
  return a.done(snow, 2);
});
export const shrineView = (st, dom) => ({ lv: st.lv, parts: st.parts ?? 0, god: dom ?? st.god, race: st.race ?? 'human', gifts: (st.gifts ?? []).map(g => g.k), broke: !!st.broke });
