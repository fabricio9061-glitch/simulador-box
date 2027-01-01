// Las marcas de los neandertales en la pared, a los lados de la boca (world/cave-art.js). Cada una tiene su lugar: no se encima ninguna.
import { hash } from '../core/rng.js';
const INK = { red: [[150, 52, 34], [176, 72, 44]], coal: [[24, 21, 26], [40, 36, 42]], dug: [[196, 188, 176], [42, 38, 48]] };
const PALE = [168, 160, 152];
// La mano en negativo: '#' es el color soplado alrededor; '.' la pared, que queda con la forma de la mano.
const HAND = ['   #######   ', '  ####.####  ', ' ###.#.#.### ', '####.#.#.####', '##.#.#.#.####', '##.#.#.#.##.#', '##.......#..#', '##.........##', '###.......###', '####.....####', ' ####...#### ', '  ###...###  ', '    ##.##    '];
// box: lo que ocupa la boca para cada lado, en puntos del dibujo. Cada lado tiene tres lugares.
export function artSpots(half, foot) { const out = []; for (let k = 0; k < 6; k++) { const s = k % 2 ? 1 : -1, r = k >> 1, x = s > 0 ? half + (r === 2 ? 15 : 0) : -half - (r === 2 ? 29 : 14); out.push([x, foot - [19, 32, 26][r]]); } return out; }
export function drawArt(px, art, cx, half, foot, sd) {
  const S = artSpots(half, foot); art.slice(0, 6).forEach((a, i) => {
    const [x, y] = [cx + S[i][0], S[i][1]], I = INK[a.c] ?? INK.coal, rnd = (u, q) => hash(u, q, sd + i * 31), put = (u, q, c, k) => px(x + u, y + q, c, k);
    if (a.k === 'hand') HAND.forEach((row, q) => [...row].forEach((ch, u) => { const U = i % 2 ? 12 - u : u; if (ch === '.') put(U, q, [196, 186, 172], 0.45); else if (ch === '#' && rnd(U, q) > 0.08) put(U, q, I[rnd(q, U) > 0.6 ? 1 : 0], 0.9); }));
    else if (a.k === 'dots') for (let n = 0; n < (a.n ?? 1); n++) {
      const u = (n % 3) * 5, q = (n > 2 ? 6 : 1) + Math.round(rnd(n, 3)); if (a.c === 'coal') for (let dy = -1; dy < 4; dy++) for (let dx = -1; dx < 4; dx++) put(u + dx, q + dy, PALE, 0.28);   // el carbón se ve porque antes frotaron la pared
      for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 3; dx++) if ((dx + dy) % 2 || dx === 1 || rnd(n * 3 + dx, dy) > 0.5) put(u + dx, q + dy, I[dy > 1 ? 1 : 0], 0.9);
    } else {
      if (a.c === 'coal') for (let q = 0; q < 10; q++) for (let u = 0; u < 10; u++) if (rnd(u, q) > 0.12) put(u, q, PALE, 0.28);
      for (let n = 0; n < 4; n++) for (let q = 0; q < 10; q++) { const u = 1 + n * 2 + Math.round(Math.sin(q / 3 + sd + i) * 0.9); if (q < rnd(n, 9) * 2 || q > 9 - rnd(n, 11) * 2) continue; put(u, q, I[a.c === 'dug' ? 1 : 0], 0.85); if (a.c === 'dug') put(u - 1, q, I[0], 0.35); }
    }
  });
}
