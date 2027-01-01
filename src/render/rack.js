// El secadero (world/drying.js): dos caballetes de troncos con tres varas atravesadas, y lo que cuelga de ellas. La armazón se dibuja una vez;
// cada pescado o tira de carne va aparte, encima, así se ve cuánto hay, cómo se va secando (de plateado o rojo a marrón) y cómo lo mueve el viento.
import { Art, M, dye, framed, made, nz } from './build-kit.js?v=889';

// Dónde cuelga cada pieza en el lienzo de 64x64: [x, y]. Las seis primeras, en la vara de atrás; las otras, en la de adelante.
export const RACK_AT = [...Array.from({ length: 6 }, (_, i) => [14 + i * 7, 25]), ...Array.from({ length: 6 }, (_, i) => [10 + i * 7, 36])];
const FISH = [dye('#8fa8bc'), dye('#b89a7c'), dye('#a8743c')], FLESH = [dye('#e8a898'), dye('#d89a68'), dye('#c88a48')], MEAT = [dye('#b8383c'), dye('#8c3a34'), dye('#64362c')];

// Una pieza, con su atadura arriba en (x, y). s: 0 fresca, 1 a medio secar, 2 seca. l: 1 si el viento la corre.
function piece(a, x, y, k, s, l = 0) {
  a.put(x + 2, y - 1, M.rope, 4); a.put(x + 3, y - 1, M.rope, 2.4); a.put(x + 2, y, M.rope, 3);
  const at = j => x + (l && j > 4 ? 1 : 0);
  if (k === 'fish') {                                                      // abierto al medio y atado por la cola
    const W = s === 2 ? [3, 2, 1, 2, 3, 4, 4, 4, 3, 2] : [3, 2, 1, 3, 4, 5, 5, 5, 4, 3, 2];
    W.forEach((w, j) => { const q = at(j) + ((6 - w) >> 1); for (let i = 0; i < w; i++) a.put(q + i, y + 1 + j, j > 3 && i > 0 && i < w - 1 ? FLESH[s] : FISH[s], 4 - i * 0.55 - (j > 8 ? 0.6 : 0)); });
    for (let j = 5; j < W.length - 1; j++) a.put(at(j) + 2, y + 1 + j, FLESH[s], j % 2 ? 1.6 : 2.4);   // la marca del espinazo
    return;
  }
  const n = s === 2 ? 9 : 11;                                              // la carne, en tiras largas y finas
  for (let j = 0; j < n; j++) { const q = at(j) + 1 + (j % 5 > 2 ? 1 : 0), w = j === n - 1 ? 2 : s === 2 && j % 3 ? 2 : 3; for (let i = 0; i < w; i++) a.put(q + i, y + 1 + j, MEAT[s], 4.2 - i * 0.9 - (j % 4 === 3 ? 0.7 : 0)); if (s < 2 && j % 4 === 1) a.put(q + 1, y + 1 + j, FLESH[0], 4.4); }
}
export const pieceFrame = (k, s, l) => made(`RACKP|${k}|${s}|${l}`, () => { const a = new Art(9, 14); piece(a, 1, 1, k, s, l); return framed(a.done()); });

// La armazón. full: con las varas cargadas (el ícono y el menú).
export function rackArt(a, color, full = 0) {
  const pole = (x0, y0, x1, y1, k, w = 2) => { const n = Math.abs(y1 - y0); for (let j = 0; j <= n; j++) { const x = Math.round(x0 + (x1 - x0) * j / n), g = (nz(x0, j >> 2, 4) - 0.5) * 0.8; for (let i = 0; i < w; i++) a.put(x + i, y0 + Math.sign(y1 - y0) * j, M.log, k + 1 - i * 1.3 + g); } };
  const rail = (x, y, w, k) => { for (let i = 0; i < w; i++) { const g = (nz(i >> 3, y, 7) - 0.5) * 0.7; a.put(x + i, y, M.log, k + 1.2 + g); a.put(x + i, y + 1, M.log, k - 0.8 + g); } a.sky(x, y, w); for (const e of [x, x + w - 1]) { a.put(e, y, M.wood, 5); a.put(e, y + 1, M.wood, 4); } };
  for (const x of [11, 52]) { pole(x + 5, 54, x, 19, 1.6); }                 // las patas de atrás
  rail(5, 23, 54, 2.6);
  if (full) for (let i = 0; i < 6; i++) piece(a, ...RACK_AT[i], i % 3 === 1 ? 'meat' : 'fish', i % 3);
  for (const x of [11, 52]) { pole(x - 6, 58, x + 1, 18, 3, 3); a.box(x - 1, 22, 5, 4, M.rope, 3); a.box(x - 1, 24, 5, 1, M.rope, 1.8); a.box(x - 3, 34, 4, 3, M.rope, 3.2); }   // las de adelante, y las ataduras de soga
  rail(2, 34, 55, 3.2);
  if (full) for (let i = 6; i < 12; i++) piece(a, ...RACK_AT[i], i % 3 === 0 ? 'meat' : 'fish', i % 3);
  for (const x of [3, 44]) for (let k = 0; k < 6; k++) a.put(x + k, 58 + (k % 2), M.stone, 3.6 - k * 0.3);   // piedras que calzan las patas
  for (let j = 0; j < 6; j++) for (let i = 0; i < 9; i++) if (j || (i && i < 8)) a.put(51 + i, 53 + j, M.bark, j < 2 ? 4.6 - (i + j) % 3 * 0.5 : 3.2 - i * 0.25);   // el tocón donde se corta, con el cuchillo clavado
  a.box(56, 48, 1, 3, M.beam, 3); a.box(56, 51, 1, 3, M.iron, 5); a.put(53, 53, M.brick, 3);
}
