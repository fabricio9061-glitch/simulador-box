// Las vasijas del pueblo, paradas contra el almacén o el campamento: las cocidas, coloradas y con su tapa; las crudas, más oscuras, secándose
// en fila; y la pila de ladrillos. Se ven de verdad las que hay (world/pottery.js), hasta las que entran.
import { Art, M, made } from './build-kit.js?v=632';

// Cada número es un tono (0 oscuro a 5 claro); '-', la guarda pintada; 'x', el hueco de la boca.
const BIG = ['.45443.', '.4xxx2.', '..432..', '.44332.', '4543321', '4--3--1', '4443321', '.43321.', '..321..'];
const SMALL = ['.4432.', '.3xx1.', '.4332.', '443321', '443221', '.3321.'];
const jar = (a, x, base, rows, raw) => rows.forEach((r, j) => [...r].forEach((q, i) => {
  if (q === '.') return;
  a.put(x + i, base - rows.length + 1 + j, q === '-' && !raw ? M.white : raw ? M.soil : M.brick, q === 'x' ? 0 : q === '-' ? 2.4 : +q - (raw ? 0.4 : 0));
}));
// La pila de ladrillos: hileras trabadas, con la cara de arriba iluminada.
const pile = (a, x, base, rows) => { for (let r = 0; r < rows; r++) { const y = base - 1 - r * 2, off = r % 2 ? 2 : 0; for (let i = 0; i < 9; i++) { const edge = (i + off) % 4 === 3; a.put(x + i, y, M.brick, edge ? 1.4 : 3.6 - i * 0.12); a.put(x + i, y + 1, M.brick, edge ? 0.8 : 2.4 - i * 0.12); } if (r === rows - 1) for (let i = 0; i < 9; i++) a.put(x + i, y - 1, M.brick, 4.6 - i * 0.12); } };
export function potsFrame(pots, raw, bricks, snow = 0) {
  const p = Math.min(4, pots), q = Math.min(3, raw), b = Math.min(3, Math.ceil(bricks / 4));
  return made(`POTS|${p}|${q}|${b}|${snow}`, () => {
    const a = new Art(26, 14); let x = 0;
    if (b) { pile(a, 0, 13, b); x = 10; }
    for (let i = 0; i < p && x < 20; i++) { const big = i % 2 === 0; jar(a, x, big ? 12 : 13, big ? BIG : SMALL, false); x += big ? 7 : 6; }
    for (let i = 0; i < q && x < 21; i++) { jar(a, x, 13, SMALL, true); x += 6; }
    return a.done(snow, 3);
  });
}
