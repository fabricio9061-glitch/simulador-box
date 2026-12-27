// Íconos 32x24 de las especies que no tienen el arte grande de hd-animals.js (mono, cocodrilo, aves, bichos...),
// dibujados con el mismo estilo que la vaca, el zorro o el ciervo: de costado mirando a la derecha, colores planos con una
// sombra (las patas de atrás más oscuras), sin contorno, ojo de 2x2 con brillo y apoyados abajo (fila 22-23).
import { fitIcon } from './icons-hd.js?v=414';
import { portrait } from '../render/portrait.js?v=414';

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
  krill(R) {
    const p = '#e88a7a', d = '#c0605a', e = '#1c1612';
    for (let i = 0; i < 6; i++) R(6 + i * 3, 11 + Math.round(Math.sin(i * 0.6) * 1), 3, 4, i % 2 ? d : p);   // segmentos
    R(24, 10, 4, 4, p); R(27, 10, 1, 1, e); R(28, 8, 4, 1, d); R(28, 13, 4, 1, d);    // cabeza, ojo y antenas
    for (let i = 0; i < 5; i++) R(9 + i * 3, 15, 1, 3, d);                            // patitas
    R(3, 10, 3, 2, d); R(3, 14, 3, 2, d);                                             // la colita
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
  flowers(R) {
    const st = '#3a7a2c', lf = '#5aa83c';
    R(2, 21, 28, 2, lf); R(4, 20, 3, 1, lf); R(24, 20, 4, 1, lf);                      // pastito
    R(8, 10, 1, 11, st); R(16, 6, 1, 15, st); R(24, 12, 1, 9, st);
    R(9, 15, 3, 2, lf); R(13, 13, 3, 2, lf); R(17, 16, 3, 2, lf); R(21, 17, 3, 2, lf);
    const bloom = (x, y, p, c) => { R(x - 1, y, 3, 1, p); R(x, y - 1, 1, 3, p); R(x - 2, y, 1, 1, p); R(x + 2, y, 1, 1, p); R(x, y - 2, 1, 1, p); R(x, y + 2, 1, 1, p); R(x, y, 1, 1, c); };
    bloom(8, 8, '#e05a6a', '#f2d24a'); bloom(16, 4, WHITE, '#f2d24a'); bloom(24, 10, '#a86ad0', '#f2d24a');
  },
  roe(R) {                                                                      // huevos de pez: un montoncito ámbar, con el ojo del que está por nacer (los colores de render/fish-nests.js)
    const egg = (x, y, b, l, d) => { R(x + 1, y, 4, 6, b); R(x, y + 1, 6, 4, b); R(x + 1, y + 5, 4, 1, d); R(x + 5, y + 2, 1, 3, d); R(x + 1, y + 1, 2, 1, l); R(x + 1, y + 2, 1, 1, l); R(x + 3, y + 3, 2, 2, K); };
    const am = ['#e8b858', '#fff0c0', '#b07c34'], na = ['#f0964a', '#ffd49a', '#b85e2c'];
    egg(11, 7, ...am); egg(16, 8, ...na);
    egg(7, 12, ...na); egg(13, 13, ...am); egg(19, 13, ...am);
    egg(10, 17, ...am); egg(16, 18, ...na);
  },
  hive(R) {
    const h = '#e0b452', d = '#b8862a', bk = '#6e4826';
    R(2, 2, 28, 3, bk); R(4, 1, 6, 1, bk);                                            // rama
    R(15, 5, 2, 2, d);
    blob(R, 10, 6, 12, 14, h);                                                        // panal colgando
    for (const y of [9, 12, 15]) R(10, y, 12, 1, d);
    R(12, 19, 8, 1, h); R(14, 20, 4, 1, h); R(15, 15, 2, 2, '#3a2410');
    const bee = (x, y) => { R(x, y, 3, 2, '#f2c43a'); R(x + 1, y, 1, 2, K); R(x + 3, y, 1, 1, K); R(x, y - 1, 2, 1, '#dfe8f4'); };
    bee(25, 10); bee(4, 14); bee(24, 17);
  },
  butterfly(R) {
    const o = '#f08a24', l = '#f8b050', d = '#2a1a12', w = '#f4f1ea';
    const up = [6, 8, 10, 10, 9, 8, 6], lo = [6, 7, 7, 6, 4];                          // ancho de cada fila del ala
    for (const m of [-1, 1]) {                                                        // alas abiertas, vista de arriba
      const row = (y, wd, c, from = 0) => R(m > 0 ? 17 + from : 15 - wd - from, y, wd, 1, c);
      up.forEach((wd, i) => { row(4 + i, wd, i === 0 ? d : o); row(4 + i, 1, d, wd - 1); });
      lo.forEach((wd, i) => { row(12 + i, wd, i === lo.length - 1 ? d : o); row(12 + i, 1, d, wd - 1); });
      row(6, 4, l, 2); row(7, 5, l, 2); row(5, 2, d, 7); row(6, 1, w, 8); row(8, 1, w, 8);
      row(14, 2, d, 4);
    }
    R(15, 5, 2, 12, d); R(14, 2, 1, 3, d); R(17, 2, 1, 3, d); R(13, 1, 1, 1, d); R(18, 1, 1, 1, d);
  },
  hopper(R) {
    const g = '#6aa83a', d = '#3a7a2c', l = '#9ad45a';
    blob(R, 8, 12, 16, 5, g); R(10, 11, 11, 3, d);                                     // cuerpo y alas
    R(9, 8, 10, 3, l); R(8, 9, 2, 3, l);                                              // muslo grande
    R(6, 10, 2, 9, d); R(4, 19, 5, 1, d);                                             // pata de atrás
    blob(R, 22, 9, 6, 7, g); eye(R, 24, 10);
    R(27, 7, 1, 2, d); R(28, 5, 1, 2, d); R(29, 3, 1, 2, d);                          // antena
    R(20, 17, 1, 4, d); R(23, 16, 1, 5, d); R(16, 17, 1, 4, d);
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
  cricket(R) {
    const b = '#7a5232', d = '#4e321e', l = '#a8744a';
    blob(R, 8, 12, 15, 6, b); R(9, 11, 13, 3, d); R(9, 12, 12, 1, l);                  // cuerpo y alas plegadas
    R(10, 9, 9, 3, l); R(9, 10, 2, 3, l);                                             // muslo
    R(7, 11, 2, 8, d); R(5, 19, 5, 1, d);                                             // pata de atrás
    R(4, 15, 4, 1, d); R(2, 16, 3, 1, d);                                             // cercos de la cola
    blob(R, 22, 10, 6, 7, b); eye(R, 24, 11);
    R(27, 9, 1, 1, d); R(26, 7, 1, 2, d); R(24, 5, 2, 1, d); R(21, 4, 3, 1, d); R(17, 3, 4, 1, d);   // antena larga hacia atrás
    R(20, 18, 1, 4, d); R(24, 17, 1, 5, d); R(15, 18, 1, 4, d);
  },
  fly(R) {
    const b = '#3a3a40', d = '#24242a', w = '#c8d6e4', ww = '#e4ecf4', e = '#b0443a';
    blob(R, 6, 3, 12, 7, w); R(8, 4, 8, 2, ww); R(8, 7, 7, 1, '#a8b8c8');             // alas transparentes
    blob(R, 8, 10, 14, 7, b); R(10, 11, 10, 2, '#4e4e56');                            // abdomen y tórax
    for (const x of [11, 14, 17]) R(x, 10, 1, 7, d);                                  // rayas
    blob(R, 21, 9, 7, 8, b); R(23, 10, 4, 4, e); R(24, 10, 1, 1, '#e07a6a');          // cabeza y ojo rojo grande
    R(27, 14, 2, 2, d);
    R(11, 17, 1, 4, d); R(15, 17, 1, 5, d); R(19, 17, 1, 4, d); R(10, 21, 2, 1, d); R(18, 21, 2, 1, d);
  },
  dragonfly(R) {
    const a = '#2f7fb4', b = '#5fc0e4', d = '#1f4f78', w = '#c8e0ee', ww = '#eef6fb', g = '#5a9a4a';
    for (let i = 0; i < 9; i++) { R(15 - (i >> 1), 3 + i, 4, 1, i % 3 ? ww : w); R(21 - (i >> 1), 3 + i, 4, 1, i % 3 ? ww : w); R(11 + (i >> 1), 21 - i, 4, 1, w); R(17 + (i >> 1), 21 - i, 4, 1, w); }
    for (let i = 0; i < 6; i++) { R(1 + i * 2, 11, 2, 2, i % 2 ? b : a); R(1 + i * 2, 13, 2, 1, d); }
    blob(R, 13, 9, 10, 6, g); R(15, 10, 6, 1, '#86c070'); blob(R, 22, 9, 6, 6, '#c8694a'); R(24, 10, 1, 1, '#ffffff'); R(22, 13, 4, 1, '#7a3a2a');
  },
  nymph(R) {
    const b = '#8c7a48', d = '#5e4e2c', l = '#b09a60';
    blob(R, 3, 10, 14, 8, b); R(5, 11, 10, 2, l); for (const x of [6, 9, 12]) R(x, 11, 1, 6, d); R(1, 12, 3, 1, d); R(1, 15, 3, 1, d);
    blob(R, 15, 11, 7, 7, b); R(17, 12, 3, 1, l); blob(R, 21, 11, 6, 6, '#7e6a3e'); eye(R, 24, 12); R(26, 15, 4, 1, '#d8c48a'); R(29, 14, 1, 1, '#d8c48a');
    for (const x of [12, 16, 20]) { R(x, 18, 1, 3, d); R(x + 1, 20, 2, 1, d); }
  },
  caterpillar(R) {
    const g = '#7ab83a', d = '#4a8a2c', l = '#b8e070', y = '#f2d24a';
    const seg = [[3, 14], [7, 12], [11, 11], [15, 11], [19, 12], [23, 11]];             // la oruga arqueada
    seg.forEach(([x, top], i) => { blob(R, x, top, 6, 22 - top, g); R(x + 1, 21, 4, 1, d); R(x + 2, top + 2, 2, 2, i % 2 ? y : l); });
    for (const [x] of seg.slice(0, 5)) R(x + 1, 22, 1, 1, d);                          // patitas
    blob(R, 25, 9, 6, 8, '#8ac84a'); eye(R, 28, 11); R(26, 7, 1, 2, d); R(29, 7, 1, 2, d);
  },
  termite(R) {                                                                          // la obrera, grande, y un soldado atrás
    const p = '#ecd8b0', l = '#fbf0d4', d = '#b89468', h = '#c0702c', r = '#8a3f1c';
    blob(R, 2, 12, 12, 8, p); R(4, 13, 7, 2, l); for (const x of [5, 8, 11]) R(x, 13, 1, 6, d);
    blob(R, 13, 13, 6, 6, p); blob(R, 18, 11, 8, 8, h); R(20, 12, 3, 1, '#e8a058'); eye(R, 22, 14);
    R(26, 13, 2, 1, r); R(26, 17, 2, 1, r); R(24, 8, 1, 3, r); R(25, 7, 3, 1, r);
    for (const x of [11, 15, 18]) { R(x, 19, 1, 3, d); R(x + 1, 21, 1, 1, d); }
  },
  mound(R) {
    const b = '#8f6242', d = '#634029', l = '#b48a5e';
    R(14, 2, 4, 3, b); R(12, 5, 7, 4, b); R(10, 9, 11, 5, b); R(8, 13, 15, 5, b); R(5, 18, 21, 4, b); R(20, 10, 3, 5, b); R(21, 8, 2, 3, b);
    R(12, 5, 2, 4, l); R(10, 9, 2, 5, l); R(8, 13, 2, 5, l); R(5, 18, 3, 2, l); R(17, 3, 2, 6, d); R(19, 9, 2, 6, d); R(21, 15, 2, 5, d); R(24, 19, 2, 3, d);
    R(14, 7, 2, 2, K); R(13, 14, 3, 2, K); R(10, 19, 3, 3, K); R(18, 18, 2, 2, K);
  },
  anthill(R) {
    const b = '#b08a5a', d = '#8a6a44', l = '#c8a878';
    R(14, 9, 4, 1, b); R(12, 10, 8, 1, b); R(10, 11, 12, 2, b); R(8, 13, 16, 2, b); R(6, 15, 20, 2, b); R(4, 17, 24, 3, b); R(2, 20, 28, 2, b);
    R(18, 11, 4, 2, d); R(20, 13, 4, 2, d); R(22, 15, 4, 2, d); R(24, 17, 4, 3, d); R(26, 20, 4, 2, d);   // lado en sombra
    R(11, 12, 3, 1, l); R(8, 15, 3, 1, l); R(6, 18, 3, 1, l);
    R(15, 9, 2, 1, K);                                                                // entrada
    const ant = (x, y) => { R(x, y, 1, 1, K); R(x + 2, y, 2, 1, K); R(x + 1, y, 1, 1, '#4a2a1a'); };
    ant(13, 14); ant(18, 17); ant(9, 19); ant(26, 22);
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
// Ícono listo para el menú (misma escala y encuadre que los demás).
export function lifeIcon(id) {
  if (!cache.has(id)) { const c = portrait(id) ?? lifeCanvas(id);   // si se la puede retratar, su cuerpo del mapa
    cache.set(id, c ? fitIcon(c) : null); }
  return cache.get(id);
}
export const LIFE_ICONS = Object.keys(ART);
