// Espantapájaros de los campos grandes: del tamaño de un aldeano y con su mismo grano (medio punto de los edificios).
// Un palo clavado en la tierra y una rama cruzada; encima, una camisa vieja remendada que cuelga de los brazos, la cabeza
// de bolsa rellena atada con una soga, ojos de botón, la boca cosida y un sombrero de paja torcido. Le asoma la paja por
// las mangas, el cuello y el ruedo. Con el viento se mecen la camisa y la paja, no el palo.
import { R, line, bake } from './rig-kit.js?v=260';
import { limb, voval, tuft } from './flesh.js?v=260';
import { hueShadeHex } from './pixel-light.js?v=260';

const ramp = c => [0.46, 0.62, 0.81, 1, 1.15, 1.32].map(k => (k === 1 ? c : hueShadeHex(c, k)));
const WOOD = ramp('#80593a'), HAY = ramp('#dcb652'), BAG = '#d8bf8c', BAGS = ramp(BAG), SHIRTS = ['#8e4a40', '#4f6a86', '#6f7a44'];
export const SCARE_W = 36, SCARE_H = 44;                                  // el pie del palo va abajo, al medio
const hay = (x, y, dx, dy, k) => { line(x, y, x + dx, y + dy, HAY[k], 1); };
const made = new Map();
export function scarecrowFrame(v = 0, f = 0) {
  const key = `${v}|${f}`;
  if (made.has(key)) return made.get(key);
  const c = bake({ t: 0 }, key, SCARE_W, SCARE_H, () => {
    const S = ramp(SHIRTS[v % SHIRTS.length]), X = 18, sway = f - 1;       // sway: -1, 0, 1
    // el palo y la rama cruzada, algo torcida
    limb(X, 10, X, 43, 2.4, 3, '#80593a'); R(X - 1, 30, 1, 2, WOOD[1]); R(X, 36, 1, 2, WOOD[1]);
    limb(2, 17, X, 16, 2, 2, '#80593a'); limb(X, 16, 34, 15, 2, 2, '#80593a');
    // paja en los puños
    for (const [x, s] of [[5, -1], [31, 1]]) for (const [dx, dy, k] of [[4, 1, 4], [4, 3, 3], [3, 5, 5], [1, 6, 3]]) hay(x, 18, s * dx + (dy > 4 ? sway : 0), dy, k);
    // el ruedo deshilachado, con paja que cuelga
    for (let i = -5; i <= 5; i++) hay(X + i, 31, sway + (i % 3 ? 0 : i > 0 ? 1 : -1), 3 + ((i * 7 + 21) % 3), [3, 5, 2, 4][(i + 8) % 4]);
    // la camisa: mangas que caen de la rama y el cuerpo relleno
    for (let x = 6; x <= 30; x++) {
      const d = Math.abs(x + 0.5 - X), top = 14 + (d > 4 ? 0 : 0), body = d < 6.6, low = body ? 31 + Math.round(tuft(x * 0.9, v * 3)) : 21 + Math.round((12.5 - d) * 0.5 + tuft(x * 0.7, 4) * 0.8);
      for (let y = top; y <= low; y++) {
        const w = 6.6 - (y > 25 ? 0 : Math.max(0, (y - 20) * 0.12)); if (body && y > 24 && d > w) continue;
        const lean = y > 24 ? sway * (y - 24) / 8 : 0, fold = tuft(x * 0.55 + lean, y * 0.16 + 7);
        let k = y === top ? 5 : y < top + 2 ? 4 : body && d > 4.6 ? 2 : fold > 0.35 ? 4 : fold < -0.4 ? 2 : 3;
        if (y === low || (!body && y > low - 2)) k = 2;
        R(x + Math.round(lean), y, 1, 1, S[k]);
      }
    }
    R(X - 6, 21, 1, 9, S[1]); R(X + 6, 21, 1, 9, S[1]);                    // el hueco debajo de cada manga
    R(X + 1, 24, 4, 4, '#c4a466'); R(X + 1, 24, 4, 1, '#dcc084'); for (const [a, b] of [[0, 24], [5, 25], [0, 27], [5, 28]]) R(X + a, b, 1, 1, '#4c3426');   // el remiendo, con sus puntadas
    R(X - 4, 19, 2, 2, S[1]); R(X - 3, 19, 1, 1, HAY[4]);                  // un agujero por donde se ve la paja
    R(X - 6, 28, 12, 1, '#b89a62'); R(X - 6, 28, 2, 1, '#8a7046'); R(X - 2, 29, 1, 3, '#b89a62');   // la soga de la cintura
    // el cuello de paja y la cabeza de bolsa
    for (let i = -3; i <= 3; i++) hay(X + i, 14, i * 0.7, 2, i % 2 ? 3 : 5);
    voval(X, 9.2, 5, 5.2, BAG); R(X - 3, 13, 6, 1, '#8a6a40');              // atada abajo
    R(X - 3, 8, 2, 2, '#33262a'); R(X - 3, 8, 1, 1, '#7a6a66'); line(X + 1, 8, X + 3, 10, '#33262a'); line(X + 3, 8, X + 1, 10, '#33262a');   // un ojo de botón y otro cosido
    R(X - 2, 11, 5, 1, '#6e4432'); for (const a of [-2, 0, 2]) R(X + a, 10 + (a ? 0 : 1), 1, a ? 2 : 1, '#6e4432'); R(X - 4, 10, 1, 1, BAGS[1]);   // la boca cosida
    // el sombrero de paja, torcido
    for (let x = -9; x <= 9; x++) { const y = 5 + Math.round(x * 0.13 + (Math.abs(x) > 6 ? 1 : 0)); R(X + x, y, 1, 2, HAY[(x * 5 + 45) % 4 === 0 ? 2 : 4]); R(X + x, y + 1, 1, 1, HAY[Math.abs(x) > 7 ? 3 : 2]); }
    R(X + 9, 8, 1, 1, HAY[3]); R(X - 9, 6, 1, 1, HAY[2]);
    for (let j = 0; j < 5; j++) { const w = [4, 6, 8, 8, 9][j]; for (let i = 0; i < w; i++) R(X - (w >> 1) + i - (j < 2 ? 1 : 0), 1 + j, 1, 1, HAY[j === 0 ? 5 : i < 1 || i > w - 2 ? 2 : (i + j * 2) % 4 === 0 ? 3 : 4]); }
    R(X - 4, 4, 9, 1, '#7a3630'); R(X - 4, 4, 2, 1, '#56262c');             // la cinta
  });
  made.set(key, c);
  return c;
}
