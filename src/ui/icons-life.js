// Íconos 32x24 de las especies que no tienen el arte grande de hd-animals.js (mono, cocodrilo, aves, bichos...),
// dibujados con el mismo estilo que la vaca, el zorro o el ciervo: de costado mirando a la derecha, colores planos con una
// sombra (las patas de atrás más oscuras), sin contorno, ojo de 2x2 con brillo y apoyados abajo (fila 22-23).
import { fitIcon } from './icons-hd.js?v=917';
import { landIcon } from './icons-land.js?v=917';
import { NATURE_ART } from './icons-nature.js?v=917';
import { portrait } from '../render/portrait.js?v=917';

const K = '#1c1612', WHITE = '#f4f1ea';
const eye = (R, x, y) => { R(x, y, 2, 2, K); R(x, y, 1, 1, '#ffffff'); };
const blob = (R, x, y, w, h, c) => { R(x + 1, y, w - 2, h, c); R(x, y + 1, w, h - 2, c); };
// Cuerpo de ave posada (de la fila 9 a la 19), algo inclinado; el ala, más oscura, del lado de atrás y la punta hacia la cola.
const BIRD = [[13, 21], [11, 22], [10, 22], [9, 22], [9, 22], [9, 21], [9, 21], [10, 20], [10, 19], [11, 18], [12, 17]];
function perched(R, body, wing, edge) {
  BIRD.forEach(([a, b], i) => R(a, 9 + i, b - a + 1, 1, body));
  BIRD.forEach(([a], i) => { if (i >= 1 && i <= 9) R(a, 9 + i, 8 - Math.max(0, i - 6), 1, wing); });
  R(8, 17, 3, 1, wing); R(7, 18, 3, 1, wing); if (edge) R(10, 15, 7, 1, edge);
}

const ART = {
  monkey(R) {
    const b = '#8a5a32', d = '#6a4224', l = '#e0b88a';
    R(3, 9, 2, 10, d); R(3, 8, 4, 2, d); R(6, 9, 2, 2, d); R(5, 18, 4, 2, d);          // cola enroscada
    blob(R, 7, 11, 12, 10, b); R(13, 13, 5, 7, l);                                    // cuerpo sentado y panza
    R(7, 16, 9, 6, b); R(7, 21, 7, 2, d);                                             // pierna y pie
    R(17, 14, 2, 8, d); R(17, 21, 4, 2, d);                                           // brazo
    blob(R, 14, 3, 10, 9, b); R(16, 3, 7, 1, d);                                      // cabeza
    R(19, 5, 6, 6, l); R(13, 6, 2, 3, l);                                             // cara y oreja
    eye(R, 21, 6); R(23, 9, 2, 1, d);
  },
  tortoise(R) {
    const s = '#c08a3c', d = '#8e6228', l = '#e2b45e', k = '#6e4a22', p = '#a8925c', q = '#7e6c42';
    R(6, 17, 5, 6, q); R(18, 17, 4, 6, q);                                            // patas de atrás (las del otro lado)
    R(3, 17, 3, 2, q);                                                                // cola
    [[11, 9], [9, 13], [7, 17], [6, 19], [5, 21], [5, 21], [4, 23], [4, 23], [4, 23], [4, 23]].forEach(([x, w], i) => R(x, 6 + i, w, 1, i < 2 ? l : i < 7 ? s : d));   // cúpula
    R(3, 16, 25, 2, l); R(4, 18, 22, 1, d);                                           // borde
    R(12, 8, 6, 5, l); R(13, 9, 4, 3, s); R(6, 11, 4, 4, l); R(7, 12, 2, 2, s); R(20, 11, 4, 4, l); R(21, 12, 2, 2, s);   // placas
    R(10, 9, 1, 6, k); R(19, 9, 1, 6, k); R(11, 14, 8, 1, k);
    R(9, 18, 5, 5, p); R(21, 18, 5, 5, p); R(9, 22, 5, 1, k); R(21, 22, 5, 1, k);      // patas de columna
    R(25, 13, 4, 4, p); blob(R, 26, 9, 6, 6, p); R(27, 9, 4, 1, q); R(30, 13, 2, 1, q); eye(R, 28, 11);   // cuello y cabeza
  },
  anteater(R) {
    const b = '#8a7a66', d = '#5a4c3e', s = '#262020', w = '#e8e2d6';
    blob(R, 0, 6, 8, 11, d); R(1, 4, 5, 3, d);                                         // cola peluda
    blob(R, 6, 9, 16, 9, b);
    for (let i = 0; i < 7; i++) { R(19 - i, 10 + i, 3, 1, s); R(21 - i, 10 + i, 1, 1, w); }   // banda negra y blanca
    R(8, 17, 3, 5, d); R(17, 17, 3, 5, d); R(11, 17, 3, 5, b); R(20, 17, 3, 5, b);
    R(8, 22, 3, 1, s); R(11, 22, 3, 1, s); R(17, 22, 3, 1, s); R(20, 22, 3, 1, s);
    R(21, 10, 5, 5, b); R(25, 11, 4, 3, b); R(29, 12, 2, 2, b); R(31, 12, 1, 2, s);  // cabeza y hocico largo
    R(22, 9, 2, 1, d); eye(R, 23, 11);
  },
  jaguar(R) {
    const c = '#e2a23a', d = '#b8801e', l = '#f6e2b4', s = '#3a2a1a';
    R(2, 9, 5, 2, c); R(1, 10, 2, 5, c); R(1, 14, 2, 1, s);                           // cola
    blob(R, 6, 9, 18, 8, c); R(9, 15, 14, 2, l);
    R(8, 16, 3, 6, d); R(18, 16, 3, 6, d); R(11, 16, 3, 6, c); R(21, 16, 3, 6, c);
    for (const [x, y] of [[8, 10], [12, 9], [16, 10], [20, 9], [10, 12], [14, 13], [18, 12], [22, 12], [7, 13]]) { R(x, y, 2, 1, s); R(x, y + 1, 1, 1, s); }
    blob(R, 22, 6, 8, 7, c); R(28, 9, 3, 3, l); R(30, 9, 1, 1, s);                  // cabeza y hocico
    R(23, 5, 2, 2, c); R(23, 6, 1, 1, s); eye(R, 25, 8); R(28, 12, 2, 1, s);
    R(26, 6, 1, 1, s); R(24, 11, 1, 1, s);
  },
  fish(R) {
    const b = '#8ea592', d = '#5a7a68', l = '#e6ecdf';
    R(2, 8, 3, 3, d); R(2, 15, 3, 3, d); R(4, 11, 4, 4, d);                            // cola
    blob(R, 7, 8, 18, 10, b); R(8, 8, 15, 3, d); R(9, 15, 14, 2, l);
    R(12, 6, 7, 2, d); R(14, 18, 4, 2, d);                                            // aletas
    R(10, 12, 12, 1, '#a8bca8'); R(21, 10, 1, 5, d);                                  // línea y agalla
    eye(R, 22, 11); R(25, 13, 1, 1, K);
  },
  duck(R) {
    const g = '#d8d4c8', s = '#aaa598', ch = '#7a3e24', gr = '#2f7a46', y = '#e8b840', o = '#e8902a';
    R(3, 10, 4, 4, '#2a2a2a'); R(4, 9, 2, 1, '#2a2a2a');                               // cola negra con rulo
    blob(R, 6, 11, 18, 8, g); R(7, 11, 14, 2, s); R(10, 13, 10, 3, s); R(17, 14, 3, 1, '#3a5ab0');
    R(20, 12, 4, 6, ch); R(21, 11, 3, 1, WHITE);                                      // pecho y collar
    R(22, 7, 3, 4, gr); blob(R, 21, 3, 7, 6, gr); R(22, 4, 3, 1, '#4aa86a');           // cuello y cabeza
    eye(R, 25, 5); R(28, 6, 4, 2, y);
    R(12, 19, 1, 3, o); R(17, 19, 1, 3, o); R(11, 22, 3, 1, o); R(16, 22, 3, 1, o);
  },
  frog(R) {
    const g = '#5aa83c', d = '#3a7a2c', l = '#e8d8a0';
    blob(R, 4, 13, 10, 8, d); R(2, 20, 10, 2, d);                                     // pata de atrás doblada
    blob(R, 8, 10, 15, 10, g); R(12, 16, 10, 3, l);
    blob(R, 17, 8, 10, 7, g); R(19, 13, 8, 1, d);                                     // cabeza y boca
    blob(R, 19, 5, 6, 5, g); eye(R, 21, 6);                                          // ojo saltón
    R(21, 16, 2, 5, d); R(21, 21, 5, 1, d);
    R(10, 11, 2, 2, d); R(14, 10, 2, 1, d); R(9, 15, 1, 1, d);
  },
  turtle(R) {
    const sh = '#6a7e3a', dk = '#465a26', rim = '#a8b468', sk = '#9aa47e', sd = '#6e7a58';
    R(9, 8, 12, 1, sh); R(7, 9, 16, 1, sh); R(6, 10, 18, 4, sh);                       // caparazón
    R(11, 9, 1, 5, dk); R(16, 8, 1, 6, dk); R(21, 10, 1, 4, dk); R(8, 11, 14, 1, dk);
    R(5, 14, 20, 2, rim);
    R(3, 14, 3, 1, sk);                                                               // cola
    R(5, 16, 5, 2, sd); R(19, 16, 7, 2, sk); R(23, 18, 4, 1, sk);                      // aletas
    blob(R, 24, 10, 7, 5, sk); eye(R, 27, 11); R(29, 14, 2, 1, sd);
  },
  crab(R) {
    const r = '#d04a3a', d = '#9a2a22', l = '#f08a6a';
    blob(R, 8, 12, 16, 7, r); R(10, 12, 12, 1, l);                                     // caparazón
    R(13, 9, 1, 3, d); R(18, 9, 1, 3, d); eye(R, 12, 7); eye(R, 18, 7);               // ojos en palitos
    for (const [x, y] of [[6, 17], [5, 19], [7, 15]]) { R(x, y, 3, 1, d); R(x - 1, y + 1, 1, 2, d); }
    for (const [x, y] of [[23, 17], [24, 19], [22, 15]]) { R(x, y, 3, 1, d); R(x + 3, y + 1, 1, 2, d); }
    blob(R, 2, 8, 6, 5, r); R(2, 10, 3, 1, d); R(7, 12, 2, 2, r);                      // pinzas
    blob(R, 24, 8, 6, 5, r); R(27, 10, 3, 1, d); R(23, 12, 2, 2, r);
  },
  caiman(R) {                                                                   // mismos colores que el cocodrilo del mapa (CAIMAN2)
    const b = '#7a8a3a', d = '#4a5a26', l = '#a8b25a', n = '#e8d8a0', N = '#c8b878';
    R(0, 15, 6, 2, d); R(4, 14, 7, 3, b);                                             // cola
    blob(R, 9, 11, 14, 7, b); R(10, 11, 12, 1, l); R(10, 16, 12, 1, n); R(10, 17, 12, 1, N);
    for (let x = 4; x <= 21; x += 2) R(x, x < 10 ? 13 : 10, 1, 1, (x >> 1) % 2 ? l : d);   // cresta del lomo
    R(11, 17, 3, 4, d); R(19, 17, 3, 4, b); R(10, 21, 4, 1, d); R(19, 21, 4, 1, b);
    R(22, 12, 4, 5, b); R(26, 13, 6, 3, b); R(24, 16, 8, 1, d); R(31, 13, 1, 1, '#262020');   // cabeza, hocico y nariz
    R(22, 11, 4, 1, b); R(23, 11, 2, 2, '#f2d060'); R(24, 12, 1, 1, '#262020');       // ojo amarillo
  },
  shark(R) {
    const g = '#6e7884', d = '#4e5864', w = '#e8ecf0';
    R(1, 7, 2, 4, d); R(2, 10, 3, 2, d); R(1, 15, 2, 3, d); R(3, 13, 3, 2, d);         // cola
    blob(R, 5, 11, 22, 6, g); R(9, 15, 17, 2, w);
    R(26, 12, 4, 3, g); R(29, 13, 2, 2, g);
    R(13, 10, 5, 1, g); R(14, 9, 4, 1, g); R(15, 8, 3, 1, g); R(16, 7, 2, 1, g);       // aleta de arriba
    R(18, 17, 4, 2, d); R(21, 12, 1, 3, d); R(22, 12, 1, 3, d);
    eye(R, 24, 12);
  },
  iceberg(R) {
    const w = '#f6f9fd', s = '#dbe6f3', b = '#9fd2ea', d = '#6fb0d6', D = '#4f8fbe', u = '#7fd6d8', U = '#58bcc8';
    R(3, 11, 25, 5, w); R(5, 10, 20, 1, w); R(16, 12, 9, 2, s); R(5, 14, 8, 1, s);                       // la tapa nevada
    R(9, 7, 9, 4, w); R(11, 4, 6, 3, w); R(13, 2, 3, 2, w); R(16, 4, 3, 7, b); R(15, 2, 1, 9, s); R(18, 7, 3, 4, b);   // el pico
    R(4, 16, 23, 3, b); R(6, 16, 3, 3, d); R(13, 17, 4, 2, d); R(21, 16, 2, 3, d); R(5, 18, 21, 1, D);   // la pared
    R(2, 19, 27, 1, '#eaf8ff'); R(5, 20, 21, 2, u); R(8, 22, 14, 1, U);                                  // lo de abajo del agua
  },
  whale(R) {
    const k = '#2e3842', d = '#20272f', l = '#6a7682', c = '#d6d0bc';
    R(0, 8, 3, 2, d); R(0, 14, 3, 2, d); R(2, 10, 3, 4, d);                           // la cola
    R(4, 11, 4, 3, k); blob(R, 7, 8, 14, 9, k); blob(R, 19, 6, 12, 11, k);           // el cuerpo y la cabeza grande
    R(10, 15, 10, 2, l); R(15, 17, 6, 2, d);                                          // la panza clara y la aleta del pecho
    R(20, 12, 10, 1, '#151a20'); R(21, 13, 8, 1, '#a08c6a');                          // la boca arqueada y las barbas
    R(24, 6, 2, 1, c); R(27, 7, 2, 1, c); R(29, 9, 2, 1, c); R(26, 15, 2, 1, c);    // callosidades
    R(19, 11, 1, 1, '#0c0f12');
    R(22, 2, 1, 3, '#e8f0f6'); R(25, 2, 1, 3, '#e8f0f6'); R(21, 1, 1, 1, '#e8f0f6'); R(26, 1, 1, 1, '#e8f0f6');   // el soplido en V
  },
  owl(R) {
    const b = '#8a6038', d = '#5a3c20', l = '#d8bc8c', y = '#e8b840';
    R(4, 20, 24, 2, '#6e4826');                                                       // rama
    blob(R, 11, 9, 10, 11, b); R(16, 11, 5, 8, l); R(17, 13, 1, 1, d); R(19, 15, 1, 1, d); R(17, 17, 1, 1, d);
    R(11, 11, 6, 8, d); R(9, 17, 3, 3, d);                                            // ala y cola
    blob(R, 14, 3, 9, 7, b); R(14, 2, 2, 2, d); R(21, 2, 2, 2, d);                     // cabeza y penachos
    R(18, 4, 5, 5, l); R(19, 5, 3, 3, y); R(20, 6, 1, 1, K); R(23, 7, 1, 2, '#b89038');
    R(15, 20, 2, 1, y); R(18, 20, 2, 1, y);
  },
  eagle(R) {
    const b = '#5a3a1e', d = '#3e2814', y = '#e8b840';
    R(2, 20, 26, 2, '#6e4826');
    R(4, 17, 6, 3, WHITE);                                                            // cola blanca
    perched(R, b, d, '#6e4a28');
    blob(R, 18, 3, 8, 7, WHITE); R(18, 8, 4, 2, WHITE);                               // cabeza blanca
    eye(R, 21, 5); R(26, 5, 3, 2, y); R(27, 7, 2, 1, y);
    R(14, 19, 2, 1, y); R(18, 19, 2, 1, y);
  },
  vulture(R) {
    const k = '#2c2828', g = '#4e4848', r = '#c85a4a';
    R(2, 20, 26, 2, '#6e4826');
    R(4, 17, 6, 3, k);
    perched(R, k, g, '#5e5858');
    R(18, 8, 5, 3, '#e8e2d6');                                                        // collar de plumas
    R(21, 5, 2, 4, r); blob(R, 21, 2, 6, 5, r); eye(R, 23, 3); R(27, 4, 2, 2, '#e8d8a0'); R(28, 6, 1, 1, '#e8d8a0');
    R(13, 20, 2, 1, '#a8a098'); R(17, 20, 2, 1, '#a8a098');
  },
  heron(R) {
    const g = '#8e98a4', d = '#6a737f', w = '#ecebe4', k = '#232328', y = '#e2b544', l = '#4a4038';
    R(11, 17, 1, 6, l); R(14, 17, 1, 6, l); R(10, 22, 3, 1, l); R(13, 22, 3, 1, l);   // patas largas
    blob(R, 7, 11, 11, 7, g); R(8, 12, 7, 3, d); R(6, 14, 3, 2, d);                   // cuerpo, ala y cola
    R(14, 16, 4, 1, k);                                                               // el costado negro
    R(16, 8, 2, 4, w); R(15, 5, 2, 4, w); R(16, 2, 2, 4, w);                          // cuello en S
    R(16, 1, 5, 3, w); R(16, 1, 5, 1, k); R(14, 2, 2, 1, k);                          // cabeza, gorro y cresta
    R(19, 2, 1, 1, k); R(21, 2, 6, 1, y); R(21, 3, 3, 1, y);                          // ojo y pico
  },
  swallow(R) {
    const n = '#1e2e6a', s = '#3a50a0', r = '#c84a3a';
    R(1, 18, 30, 1, '#6a6a70');                                                       // alambre
    R(1, 11, 7, 1, n); R(1, 15, 7, 1, n); R(5, 12, 6, 3, n);                          // cola en tijera
    R(8, 11, 11, 3, s);                                                               // ala
    blob(R, 11, 10, 11, 7, n); R(14, 14, 8, 3, WHITE);
    blob(R, 19, 7, 7, 6, n); R(23, 11, 3, 2, r); R(25, 8, 1, 1, r);
    eye(R, 21, 9); R(26, 10, 2, 1, K);
    R(16, 17, 1, 1, K); R(19, 17, 1, 1, K);
  },
  roe(R) {                                                                      // huevos de pez: un montoncito ámbar, con el ojo del que está por nacer (los colores de render/fish-nests.js)
    const egg = (x, y, b, l, d) => { R(x + 1, y, 4, 6, b); R(x, y + 1, 6, 4, b); R(x + 1, y + 5, 4, 1, d); R(x + 5, y + 2, 1, 3, d); R(x + 1, y + 1, 2, 1, l); R(x + 1, y + 2, 1, 1, l); R(x + 3, y + 3, 2, 2, K); };
    const am = ['#e8b858', '#fff0c0', '#b07c34'], na = ['#f0964a', '#ffd49a', '#b85e2c'];
    egg(11, 7, ...am); egg(16, 8, ...na);
    egg(7, 12, ...na); egg(13, 13, ...am); egg(19, 13, ...am);
    egg(10, 17, ...am); egg(16, 18, ...na);
  },
  bat(R) {
    const b = '#9a7c64', d = '#76604e', m = '#c0a488', f = '#4e3e34';
    for (const m2 of [-1, 1]) {                                                        // alas abiertas en vuelo, de frente
      const row = (y, a, wd, c) => R(m2 > 0 ? 16 + a : 16 - a - wd, y, wd, 1, c);
      [[6, 6, 4], [7, 5, 7], [8, 4, 10], [9, 3, 12], [10, 3, 13], [11, 3, 12], [12, 3, 10], [13, 3, 8]].forEach(([y, a, wd]) => row(y, a, wd, d));
      row(14, 5, 2, d); row(14, 10, 2, d); row(13, 13, 1, f);                          // borde festoneado
      row(8, 6, 1, f); row(9, 9, 1, f); row(10, 12, 1, f); row(11, 8, 1, f);           // dedos
      row(6, 9, 1, f); row(7, 11, 1, f); row(8, 13, 1, f);
    }
    blob(R, 13, 7, 6, 10, b); R(14, 12, 4, 4, m);                                     // cuerpo y pecho claro
    R(13, 4, 2, 3, b); R(17, 4, 2, 3, b); R(13, 4, 1, 1, f); R(18, 4, 1, 1, f);        // orejas
    R(14, 8, 1, 1, K); R(17, 8, 1, 1, K); R(15, 10, 2, 1, f);                         // ojitos y nariz
    R(14, 17, 1, 2, f); R(17, 17, 1, 2, f);                                           // patitas
  },
};

const cache = new Map();
// Lienzo 32x24 con el dibujo (null si la especie no tiene ícono acá).
export function lifeCanvas(id) {
  const f = ART[id];
  if (!f) return null;
  const c = document.createElement('canvas'); c.width = 32; c.height = 24;
  const x = c.getContext('2d');
  f((a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); });
  return c;
}
// Los muy largos, enteros, quedaban como una rayita: se muestra esta parte de adelante.
const FRONT = { caiman: 0.6 };
const front = (c, part) => {
  const o = document.createElement('canvas'), w = o.width = Math.round(c.width * part); o.height = c.height;
  o.getContext('2d').drawImage(c, c.width - w, 0, w, c.height, 0, 0, w, c.height); return o;
};
// Ícono listo para el menú (misma escala y encuadre que los demás).
export function lifeIcon(id, ill = null) {                                 // ill: lo que se le nota en el cuerpo a ese animal (illOf, render/portrait.js)
  if (NATURE_ART[id]) return landIcon(id);                                // hormiguero, termitero, panal y flores: un terrón de isla, como los de Terreno
  const key = id + (ill?.key ?? ''); if (ill && cache.size > 600) cache.clear();
  if (!cache.has(key)) { let c = portrait(id, 1, ill) ?? lifeCanvas(id); if (c && FRONT[id]) c = front(c, FRONT[id]);   // si se la puede retratar, su cuerpo del mapa
    cache.set(key, c ? fitIcon(c, 20, k => portrait(id, k, ill)) : null); }
  return cache.get(key);
}
export const LIFE_ICONS = Object.keys(ART);
