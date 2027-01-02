// El bebedero y el comedero del corral (world/troughs.js). Se dibujan en su casilla como las cercas (render/walls.js) y se ve cuánto les queda:
// el agua baja por adentro de la batea y el pasto (o el trigo) asoma en montón por encima de los listones.
import { Art, M, framed, made } from './build-kit.js?v=919';
import { vnoise } from './noise.js';
import { CAP } from '../world/troughs.js';

export const STEPS = 5;                                                       // cuántos niveles distintos se dibujan
export const stepOf = t => (!t || t.v < 0.03 ? 0 : Math.max(1, Math.min(STEPS, Math.ceil(t.v / CAP[t.k] * STEPS))));
const planks = (a, x, y, w, h, k) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) a.put(x + i, y + j, M.wood, k - j * 0.55 + (vnoise((x + i) / 3.4, (y + j) * 1.7, 11) > 0.66 ? -0.8 : 0)); };

// La batea: cuatro tablas gruesas con dos zunchos, sobre dos tacos.
function water(a, n) {
  for (const x of [2, 12]) { a.box(x, 12, 2, 2, M.beam, 1.6); a.box(x, 12, 1, 2, M.beam, 2.6); }
  a.box(0, 4, 16, 1, M.wood, 4.4); a.box(0, 5, 1, 4, M.wood, 4.2); a.box(15, 5, 1, 4, M.wood, 2.6);
  a.box(1, 5, 14, 3, M.dark, 1); a.box(1, 5, 14, 1, M.wood, 0.8);             // adentro, la tabla del fondo en sombra
  const top = n ? 8 - Math.ceil(n * 3 / STEPS) : 9;
  for (let y = top; y < 8; y++) for (let x = 1; x < 15; x++) a.put(x, y, M.water, y === top ? 2.6 : 3.2 + (vnoise(x / 2.6, y, 5) > 0.6 ? 0.7 : 0));
  if (n) { a.box(3, 7, 4, 1, M.water, 5); a.put(10, Math.min(7, top + 1), M.water, 5); }
  a.box(0, 8, 16, 1, M.wood, 5); planks(a, 0, 9, 16, 4, 3.9); a.box(0, 11, 16, 1, M.wood, 1.3);
  for (const x of [3, 12]) { a.box(x, 8, 1, 5, M.iron, 3.6); a.put(x, 8, M.iron, 4.8); a.put(x, 12, M.iron, 2); }
}
// El pesebre: dos caballetes cruzados y listones separados, por donde se ve lo que hay.
function food(a, n, grain) {
  const R = grain ? M.straw : M.leaf, lit = (x, y) => (grain ? 3.6 : 3) + (vnoise(x / 1.5, y / 2.6, 9) - 0.5) * 2.6;
  const heap = n ? -1 + n : -9;
  a.box(1, 5, 14, 1, M.wood, 3.6); a.box(1, 6, 14, 1, M.dark, 1);               // el larguero de atrás
  for (let x = 1; x < 15; x++) {                                            // el montón
    const u = (x - 7.5) / 7, h = n ? Math.round(heap * (1 - u * u) + vnoise(x / 1.3, 3, 4) * 1.6) : -9;
    for (let y = 7 - Math.max(0, h); y < 8 && n; y++) a.put(x, y, grain || vnoise(x / 1.2, y / 3.1, 14) < 0.62 ? R : M.straw, lit(x, y) + (y === 7 - h ? 0.9 : 0) - (x > 11 ? 0.6 : 0));   // pasto cortado: ya tiene briznas secas
    if (n > 1 && vnoise(x / 1.1, 8, 6) > 0.72) a.put(x, 6 - Math.max(0, h), grain ? M.straw : M.leaf, 4.6);
  }
  for (let y = 8; y < 12; y++) for (let x = 2 + ((y - 8) >> 1); x < 14 - ((y - 8) >> 1); x++) a.put(x, y, n > (y < 10 ? 1 : 0) ? R : M.dark, n > (y < 10 ? 1 : 0) ? lit(x, y) - 1.3 : 0.8);
  for (const x of [3, 6, 9, 12]) { const s = x < 7 ? 1 : 0; for (let y = 8; y < 12; y++) a.put(x + (y > 9 ? (x < 7 ? s : -1) : 0), y, M.wood, 4 - (y - 8) * 0.5); }
  a.box(0, 7, 16, 1, M.wood, 4.8); a.box(0, 8, 16, 1, M.wood, 2.2);
  a.line(1, 8, 4, 13, M.beam, 3.8); a.line(14, 8, 11, 13, M.beam, 2.8); a.line(4, 10, 1, 13, M.beam, 2.4); a.line(11, 10, 14, 13, M.beam, 1.8);
  a.box(4, 11, 8, 1, M.wood, 2.4);
  if (n && !grain) { a.put(5, 9, M.leaf, 4.4); a.put(10, 9, M.leaf, 4); }
  if (n && grain) { a.put(7, 12, M.straw, 4); a.put(9, 13, M.straw, 3); }
}
// kind: 21 el bebedero, 22 el comedero. Mide como las piezas de cerca: pad a los costados y up por arriba de la casilla.
export function troughArt(kind, step, grain, snow, W, H, pad, up) {
  return made(`TROUGH|${kind}|${step}|${grain ? 1 : 0}|${snow}`, () => {
    const a = new Art(W, H); a.ox = pad; a.oy = up;
    kind === 21 ? water(a, step) : food(a, step, grain);
    a.sky(0, kind === 21 ? 4 : 7, 16, 1);
    const rim = framed(a.done(snow ? 0.7 : 0, kind)), c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'); x.fillStyle = 'rgba(16,24,8,0.24)'; x.fillRect(pad, up + 13, 16, 1); x.fillRect(pad + 1, up + 14, 15, 1);
    x.drawImage(rim, -1, -1); return c;
  });
}
