// El retrato de los bichos para el menú, la ficha y los contadores. En el mapa miden de 5 a 12 puntos (bug-frames.js) y
// agrandados se veían como cuadrados enormes al lado de los demás; acá están vistos de cerca, con el mismo punto, los
// mismos seis tonos y el mismo borde que el escorpión o la vaca. Los colores son los que tienen en el mapa.
import { voval, flesh, limb } from './flesh.js?v=795';
import { bake, line, px, put } from './rig-kit.js?v=795';
import { tones } from './pixel-light.js?v=795';
import { TADS } from './tadpole-art.js';
import { BUTTERFLIES } from '../world/insects.js';

// Pata de insecto: fémur que sube hasta la rodilla y tibia que baja al piso.
const leg = (x0, y0, kx, ky, x1, y1, c, c2 = c, foot = 1) => { line(x0, y0, kx, ky, c); line(kx, ky, x1, y1, c2); if (foot) px(Math.round(x1) + foot, Math.round(y1), c2); };
const eye = (x, y, r, c, shine = '#fff6e4') => { voval(x, y, r, r * 1.15, c); px(Math.floor(x - r * 0.4), Math.floor(y - r * 0.5), shine); };
// Superficie plana (un ala): los puntos adentro del contorno P; tint(x, y, d) da el color según lo lejos que está del borde.
function sheet(P, tint) {
  const xs = P.map(p => p[0]), ys = P.map(p => p[1]);
  for (let j = Math.floor(Math.min(...ys)); j <= Math.max(...ys); j++) for (let i = Math.floor(Math.min(...xs)); i <= Math.max(...xs); i++) {
    const x = i + 0.5, y = j + 0.5; let inn = false, d = 99;
    for (let a = 0, b = P.length - 1; a < P.length; b = a++) {
      const [ax, ay] = P[a], [bx, by] = P[b], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) inn = !inn;
      d = Math.min(d, Math.hypot(x - ax - dx * t, y - ay - dy * t));
    }
    if (inn) { const v = tint(x, y, d); if (v) typeof v === 'string' ? px(i, j, v) : put(i, j, v); }
  }
}
// Ala de vidrio: celeste clarito, con las venas y el borde de adelante más oscuros.
const glass = (P, veins = []) => {
  sheet(P, (x, y, d) => (d < 0.8 ? '#a9bfd2' : y < P[0][1] - 5 ? '#e6f0f8' : '#ccdcea'));
  for (const v of veins) line(...v, '#9db4c8');
};

// Mariposa de arriba, con las alas abiertas.
function butterfly(B) {
  const W = tones(B.wing), E = tones(B.edge), F = [[1, 11.5], [6, 5], [12, 1.5], [16.5, 0.8], [17.6, 3], [16, 9], [12.5, 14.5], [1, 16]], H = [[1, 14], [8, 14.5], [13.4, 15], [14.6, 19], [12, 24], [8, 26.4], [5, 25], [1, 19]];
  for (const m of [-1, 1]) {
    const at = (P, f) => sheet(P.map(([x, y]) => [20 + m * x, y]), (x, y, d) => f(Math.abs(x - 20), y, d));
    const vein = (u, y, n, ox, oy) => { const a = Math.atan2(y - oy, u - ox) * n; return Math.abs(a - Math.round(a)) < 0.13 * n / 4 && Math.hypot(u - ox, y - oy) > 5; };
    at(H, (u, y, d) => (d < 2.2 ? (d > 0.9 && (Math.floor(u) + Math.floor(y)) % 3 === 0 ? B.dot : E[3]) : vein(u, y, 4, 0, 15) ? E[4] : W[u < 4 ? 2 : y > 21 ? 2 : 3]));
    at(F, (u, y, d) => {
      const tip = u + (9 - y) * 0.5 > 16.5;                                 // la punta negra con sus pintas blancas
      if (d < 1.5 || tip) return tip && d > 1 && (Math.floor(u) * 2 + Math.floor(y)) % 5 < 1 ? B.dot : E[y < 5 ? 4 : 3];
      return vein(u, y, 4.4, 0, 14) ? E[4] : W[y > 12 ? 2 : u > 5 && y < 9 ? 5 : u > 3 ? 4 : 3];
    });
    line(20 + m * 0.6, 7, 20 + m * 3.4, 1.6, '#4a382c'); px(Math.round(19.5 + m * 4), 1, '#4a382c');   // las antenas, con su botón
  }
  flesh([[20, 9, 1.5], [20, 13, 2], [20, 17, 1.6], [20, 22, 1]], { base: '#4a382c', back: '#5e4a3a' }, { plain: true });
  px(19, 8, '#fff4e0'); px(20, 8, '#fff4e0'); px(19, 12, '#7a624c'); px(20, 15, '#7a624c');
}

// Saltamontes (corto y verde) y grillo (oscuro, de antenas largas y con los dos pelitos de la cola).
function hopper(C, cri) {
  const g = 27;
  leg(22, 20, 19, 21.4, 17, g, C.legD); leg(28, 19, 29.4, 21.6, 30, g, C.legD);
  flesh([[5.4, 18.4, 1.5], [12, 17.6, 3], [20, 16.4, 4], [26, 15.4, 4]], { base: C.body, back: C.back, belly: C.belly, backAt: -0.3, bellyAt: 0.35 }, { fur: { n: 0.05, e: 0, s: 3 } });
  for (const x of [8, 11, 14, 17]) line(x, 18, x - 0.6, 20.4, C.line);     // los anillos de la panza
  sheet([[3.4, 14.6], [12, 12], [22, 11.4], [23, 14], [18, 16.6], [4, 17]], (x, y, d) => tones(C.wing)[d < 0.8 ? 2 : y < 13 + (22 - x) * 0.14 ? 4 : 3]);   // el ala plegada
  line(6, 15.6, 21, 13.4, C.line);
  flesh([[23, 14.6, 3.4], [26.4, 14.8, 3.6]], { base: C.back, belly: C.body, bellyAt: 0.4 }, { seam: true, plain: false });   // el pecho, como una montura
  voval(31, 14.6, 3.6, 4.4, { base: C.head, back: C.back, belly: C.belly, bellyAt: 0.55 }, { seam: true });
  eye(31.6, 12.6, 1.6, C.eye); px(33, 17, C.line); px(32, 18, C.line);
  if (cri) { line(32, 10, 27, 5, C.ant); line(27, 5, 17, 3, C.ant); line(33, 10.6, 36, 5, C.ant); line(36, 5, 37, 1, C.ant); line(5, 18, 2, 15.6, C.ant); line(5, 19, 2, 20, C.ant); }
  else { line(32, 10, 34.6, 5.6, C.ant); line(33.4, 10.6, 37.4, 7, C.ant); }
  leg(25, 19, 25.6, 22.4, 24, g, C.leg, C.legD);
  limb(19, 17.6, 9.4, 8.4, 5, 2.4, C.leg, 0, true); voval(9, 8.4, 1.5, 1.5, C.knee);   // el muslo grande, la rodilla y la canilla con espinas
  for (let k = 0; k < 4; k++) px(Math.round(17 - k * 2.2), Math.round(15.4 - k * 2.1), C.line);
  line(8.6, 9.4, 4.4, g, C.legD, 1); line(4.4, g, 8, g, C.legD, 1); for (const k of [14, 18, 22]) px(Math.round(8.6 - (k - 9.4) * 0.24) - 1, k, C.knee);
}
const HOP = { body: '#6aa63a', back: '#8cc84a', belly: '#d2d484', wing: '#84983a', head: '#7eb842', leg: '#8ccc4c', legD: '#5a9430', line: '#467e28', knee: '#c06a4a', eye: '#4a2a1e', ant: '#6f8a3a' };
const CRI = { body: '#64452c', back: '#7a5434', belly: '#b08a5c', wing: '#8a6238', head: '#6e4a2e', leg: '#94683f', legD: '#5c3e26', line: '#3c2818', knee: '#a8744a', eye: '#1c120c', ant: '#7e5c40' };

function fly() {
  const g = 27, L = '#3a4048';
  leg(22, 19, 19, 21, 18, g, L); leg(26, 19, 29, 21, 30.4, g, L); leg(16, 19, 12, 21, 10, g, L);
  flesh([[7, 17.4, 2.4], [11, 16.6, 4.4], [16, 15.6, 5]], { base: '#5c6676', back: '#4c5666', belly: '#8d97a4', backAt: -0.35, bellyAt: 0.45 }, { fur: { n: 0.08, e: 0.4, s: 1.6 } });
  for (const x of [8, 11, 14]) line(x, 13.2, x - 0.8, 18.4, '#3a4250');
  flesh([[20, 13.8, 5], [23.6, 14, 4.8]], { base: '#566072', back: '#6d788a', belly: '#454e5c' }, { seam: true, fur: { n: 0.12, e: 0.8, s: 1.2 } });
  for (const y of [11, 13.4]) line(18, y, 24, y - 0.4, '#3f4856');          // las rayas del pecho
  glass([[22, 10.4], [15, 5], [7, 3.4], [2.4, 5.4], [3, 9], [10, 11.6], [18, 12.6]], [[20, 10.4, 5, 6], [18, 11, 6, 9], [12, 6.4, 11, 11]]);
  voval(29.4, 13.6, 3.6, 4.4, '#5c6676', { seam: true });
  voval(30.2, 12.8, 3, 3.6, { base: '#b83a34', back: '#d85a4a', belly: '#8e2a30' }); px(29, 10, '#f6b8a4'); px(30, 10, '#f6b8a4'); px(29, 11, '#f6b8a4');
  line(32.6, 11, 34.6, 9.6, L); line(31, 17.4, 32, 20.4, '#4a525e', 2); px(33, 21, '#6d788a');   // antena y trompa
  leg(24, 18, 25, 21.6, 23.6, g, '#4a525e', L); leg(19, 19, 16.4, 22, 15, g, '#4a525e', L); leg(28, 18, 31.6, 20.4, 34, g, '#4a525e', L);
}

// El mosquito: jorobado, con la trompa larga y las patas finitas de rayas claras.
function mosquito() {
  const g = 27, L = '#4e4034', C = '#cfc0a0';
  const thin = (...p) => { for (let k = 0; k + 3 < p.length; k += 2) line(p[k], p[k + 1], p[k + 2], p[k + 3], L); for (let k = 2; k + 1 < p.length - 2; k += 2) px(Math.round(p[k]), Math.round(p[k + 1]), C); };
  thin(21, 15, 14, 7, 6, 9, 3, 4); thin(22, 16, 17, 19, 14, 24, 12, g); thin(25, 16, 30, 19, 33, 24, 35, g);
  glass([[22, 11], [14, 8.4], [6, 10], [3, 13], [8, 15], [17, 14.6]], [[21, 11.4, 6, 12], [20, 12.6, 10, 14.4]]);
  flesh([[4, 21, 1.4], [8, 19.4, 2], [12, 17.6, 2.4], [16, 15.8, 2.5], [19, 14.4, 2.2]], { base: '#8a7254', back: '#6e5a44', belly: '#cdbb98', bellyAt: 0.4 });
  for (const [x, y] of [[6, 18.4], [9.4, 17], [13, 15.4], [16.4, 13.9]]) line(x, y, x + 1.2, y + 3.6, '#4a3a2c');
  flesh([[21, 12.6, 3.4], [25, 12, 3.8]], { base: '#6e5a44', back: '#8a7258', belly: '#54422f' }, { fur: { n: 0.14, e: 0.6, s: 1.2 } });
  voval(29.6, 15.4, 2.5, 2.6, '#54422f', { seam: true }); voval(30.4, 15, 1.5, 1.9, { base: '#2c5a48', back: '#4e8a70', belly: '#1c3a2e' });
  line(31.4, 17, 35.4, 23, '#33281e', 1); line(31, 13, 35, 10, L); line(30.6, 12.6, 33, 8, L); for (const [x, y] of [[33, 10], [34, 12], [31, 9], [33, 9]]) px(x, y, '#8a7a66');
  thin(23, 16, 21, 20, 19, 24, 18, g); thin(27, 15, 28, 20, 26, 24, 27, g);
}
// La larva de mosquito: colgada de la superficie por el tubito de la cola.
function wriggler() {
  for (let x = 2; x < 38; x += 1) px(x, 3 + (x % 9 < 4 ? 0 : 1), x % 9 < 4 ? '#bfe4f0' : '#7fb8d0');
  const S = [[14, 8, 1.5], [15, 11, 1.9], [17, 13.6, 2.1], [19.6, 15.6, 2.3], [22.4, 17.4, 2.6], [25.4, 19.4, 3.8]];
  line(14, 8, 11, 4, '#5a4a2c', 2); line(11, 4, 9, 3, '#d8cc9c'); line(11, 4, 12, 2.4, '#d8cc9c'); for (const [a, b] of [[10, 9], [9.4, 11], [11, 12]]) line(14, 9, a, b, '#cbbd8c');
  flesh(S, { base: '#a89262', back: '#c4b080', belly: '#7f6d44', bellyAt: 0.45 }, { seam: true });
  for (const [x, y] of [[15, 11], [17, 13.6], [19.6, 15.6], [22.4, 17.4]]) { line(x - 2, y + 1.4, x + 1.4, y - 1.6, '#7f6d44'); px(Math.round(x + 3), Math.round(y - 3), '#cbbd8c'); px(Math.round(x - 3), Math.round(y + 3), '#cbbd8c'); }
  for (const [a, b] of [[30, 16], [31, 18], [21, 23], [22, 24]]) line(25.4, 19.4, a, b, '#cbbd8c');
  voval(29.6, 23, 3.6, 3.2, { base: '#6a5234', back: '#8a7048', belly: '#3e2f1e' }, { seam: true }); px(31, 22, '#17110b'); px(32, 22, '#17110b'); px(31, 21, '#17110b');
  line(32.6, 25, 35, 25, '#d8cc9c'); line(32, 26, 34, 27, '#d8cc9c'); line(30, 26, 31, 28, '#d8cc9c');
}

// Su pupa: una coma gorda colgada de la superficie por dos trompetitas, con el ojo y las patas del mosquito ya marcados.
function wrigglerPupa() {
  for (let x = 2; x < 38; x += 1) px(x, 3 + (x % 9 < 4 ? 0 : 1), x % 9 < 4 ? '#bfe4f0' : '#7fb8d0');
  flesh([[33, 23, 1.5], [33.6, 19.6, 2], [32, 16, 2.4], [28.6, 13.4, 2.9]].reverse(), { base: '#a89262', back: '#c4b080', belly: '#7f6d44', bellyAt: 0.45 }, { seam: true });
  for (const [x, y] of [[29.4, 14], [32, 16.4], [33.4, 19.6]]) line(x - 2, y + 1.6, x + 1.6, y - 1.4, '#7f6d44');
  for (const [a, b] of [[30, 25], [32, 26], [34, 26], [35, 24]]) line(33, 23, a, b, '#cbbd8c');
  line(17, 9, 14, 4, '#5a4a2c', 2); line(23, 8, 25, 4, '#5a4a2c', 2); line(14, 4, 13, 3, '#d8cc9c'); line(25, 4, 26, 3, '#d8cc9c');
  voval(20, 15, 8.6, 7.6, { base: '#8a7048', back: '#b09a68', belly: '#5a4528' }, { seam: true });
  line(18, 20, 24, 16, '#5a4528'); line(20, 21.4, 26, 17, '#5a4528'); line(23, 11, 25, 15, '#5a4528');
  voval(15.4, 14.6, 1.9, 2.2, '#17110b'); px(15, 13, '#8a8a7a');
}
// La pupa de mosca: el barrilito marrón, con sus anillos, sobre la tierra.
function maggotPupa() {
  flesh([[10, 17, 3.6], [14, 15.6, 5.4], [19, 15, 6.2], [24, 15.4, 5.8], [29, 16.8, 3.9]], { base: '#a8642e', back: '#d08c46', belly: '#6e3a1c', bellyAt: 0.5 }, { seam: true });
  for (const [x, h] of [[11, 3], [14.4, 4.6], [18, 5.4], [21.6, 5.4], [25, 4.6], [28, 3.2]]) line(x, 15.8 - h, x + 0.8, 15.8 + h, '#7a4420');
  px(16, 11, '#f0c080'); px(17, 11, '#f0c080'); px(20, 10, '#f0c080'); px(23, 11, '#f0c080');
}

// Tres larvas gorditas amontonadas, con sus anillos.
function maggot() {
  const one = (S, dark) => {
    flesh(S, { base: dark ? '#e2d3a4' : '#f0e4bc', back: '#fbf4dc', belly: '#cdb884', bellyAt: 0.45 }, { seam: true });
    for (let k = 1; k < S.length; k++) { const [a, b, r] = S[k], [c, d] = S[k - 1], h = Math.hypot(a - c, b - d) || 1, nx = -(b - d) / h, ny = (a - c) / h; line(a - nx * r * 0.5, b - ny * r * 0.5, a + nx * r * 0.7, b + ny * r * 0.7, '#cbb680'); }
    const [x, y] = S.at(-1); px(Math.round(x), Math.round(y - 0.6), '#6a4a30'); px(Math.round(x) + 1, Math.round(y), '#6a4a30');
  };
  one([[10, 12, 2.6], [13, 9.6, 3.2], [17, 8.4, 3.5], [21, 9, 3.2], [24.4, 11, 2.4], [26.6, 13, 1.5]], true);
  one([[20, 17, 2.8], [24, 15.6, 3.4], [28, 16, 3.4], [31.4, 17.6, 2.8], [34, 19, 1.6]], true);
  one([[4, 17.6, 2.8], [8, 16.4, 3.7], [12.6, 16.6, 4], [17, 17.8, 3.6], [20.6, 19, 2.6], [23, 19.6, 1.5]]);
}

// La oruga de la limonera, verde y arqueada, con las patitas de adelante y las ventosas de atrás.
function caterpillar() {
  const S = [[4, 20, 2.8], [8, 18.4, 3.9], [12, 14.8, 4.3], [16.4, 12.6, 4.4], [21, 13.4, 4.3], [25, 16.4, 4.1], [29, 17.6, 3.9]], g = 23;
  for (const x of [4, 7, 26, 29]) { voval(x, g - 0.6, 1.4, 1.9, '#5a9a30'); }
  flesh(S, { base: '#82be46', back: '#9cd45e', belly: '#c6e08a', backAt: -0.45, bellyAt: 0.5 });
  for (let k = 1; k < S.length; k++) {                                      // los pliegues entre anillo y anillo, y una pinta amarilla en cada uno
    const [a, b, r] = S[k], [c, d] = S[k - 1], x = (a + c) / 2, y = (b + d) / 2, h = Math.hypot(a - c, b - d), nx = -(b - d) / h, ny = (a - c) / h;
    line(x - nx * r * 0.75, y - ny * r * 0.75, x + nx * r * 0.7, y + ny * r * 0.7, '#5a9a30');
    px(Math.round(a), Math.round(b), '#f2e070'); px(Math.round(a), Math.round(b) - 1, '#f2e070'); px(Math.round(a) - 1, Math.round(b), '#d8a83c');
  }
  voval(33, 16.6, 3.8, 4, { base: '#6cae3a', back: '#8cc850', belly: '#5a9a30' }, { seam: true }); eye(34.4, 16, 1.3, '#241a18'); line(32, 12.6, 31, 9.6, '#5a9a30'); line(34.6, 12.6, 36, 10, '#5a9a30'); px(36, 19, '#467e28');
}

// Escarabajo de la carroña: redondo y negro, con el brillo de una gota, los élitros cortos con sus rayas y las patas de adelante para cavar.
function beetle() {
  const g = 26, L = '#6a4638', D = '#46302c';
  leg(12, 18, 8, 19.6, 5.4, g, D); leg(19, 19, 18, 21.6, 15.6, g, D); leg(26, 18, 30, 19.4, 31, g, D);
  voval(6.6, 16.4, 3.4, 4.2, { base: '#34303f', back: '#47425a', belly: '#262230' }, { seam: true });   // la punta de la panza, que los élitros no tapan
  flesh([[10, 14.6, 5.4], [15, 12.8, 7.6], [20, 12.8, 7.4]], { base: '#322e42', back: '#4c4866', belly: '#231f2e', backAt: -0.3, bellyAt: 0.45 }, { seam: true });
  for (const [x, a, b] of [[9, 11, 16], [13, 8.4, 15], [17.4, 7.6, 14.4]]) line(x + 1.4, a, x - 0.6, b, '#1f1b29');   // las rayas de los élitros
  line(8, 18.4, 23, 18, '#1f1b29');
  flesh([[25, 14.4, 5.6], [27.6, 15.4, 4.4]], { base: '#3a3550', back: '#544f70', belly: '#262232' }, { seam: true });   // el pecho
  voval(32, 17, 2.8, 2.9, { base: '#3a3550', back: '#544f70', belly: '#262232' }, { seam: true }); eye(32.6, 16, 0.9, '#0f0c14');
  line(34.4, 18, 36.6, 18.6, '#8a5a44'); line(34, 19.2, 36, 20.4, '#8a5a44');              // las mandíbulas
  line(33.4, 14.4, 35, 11.6, L); voval(36, 11, 1.2, 1.1, '#a8684a');                        // la antena, que termina en una bolita
  line(14, 7.4, 19, 6.8, '#a9a6cc'); line(13, 8.6, 16, 8, '#dcdcf0'); px(20, 7, '#dcdcf0'); line(25, 10.6, 27.4, 11.4, '#a9a6cc');   // el brillo
  leg(13, 19, 11, 21.6, 10, g, L, D); leg(21, 19, 22.6, 21.8, 21, g, L, D); leg(28, 18.6, 32, 21, 34.6, g, L, D, 0); for (const [x, y] of [[33, 24], [35, 23]]) px(x, y, L);
}

// Hormiga y termita: panza, cintura, pecho y cabeza, y seis patas con rodilla.
function ant() {
  const g = 25, L = '#5a3222', D = '#43241a';
  leg(18, 17, 14, 14.4, 11, g, D); leg(20, 17, 21, 20, 20, g, D); leg(22, 16.4, 26, 14.6, 30, g, D);
  flesh([[4.6, 14.6, 2.6], [8, 13.4, 4.6], [11.6, 14.4, 3.4]], { base: '#5e3222', back: '#7c4a34', belly: '#4a261c' });
  for (const [x, a, b] of [[6.6, 10.4, 17.4], [9.6, 10, 17]]) line(x, a, x - 0.6, b, '#43241a');
  voval(15, 15.4, 1.6, 2, '#7c4a34'); flesh([[18.4, 14.8, 2.4], [22.4, 13.6, 2.9]], { base: '#6e3c28', back: '#8a5238' }, { seam: true });
  voval(28.4, 12.6, 4.2, 3.8, { base: '#6e3c28', back: '#8a5238', belly: '#5a2e20' }, { seam: true }); eye(29.4, 11.8, 1.1, '#1c100c');
  line(31.8, 14.4, 34, 15.4, '#a8683e'); line(31, 15.6, 33.4, 17, '#8a5238'); line(29.4, 9, 32, 5.4, L); line(32, 5.4, 36.6, 7, L); line(27.6, 9, 28.6, 5, L); line(28.6, 5, 33, 3, L);
  leg(18.6, 16.6, 15.4, 18.6, 15, g, '#8a5238', L); leg(21, 16.4, 23, 19.4, 24.6, g, '#8a5238', L); leg(23, 15.6, 27, 17.4, 28, g, '#8a5238', L);
}
function termite() {
  const g = 25, L = '#c89c62', D = '#a87c4c';
  leg(19, 18, 16, 19, 14, g, D); leg(22, 18, 22.6, 20.4, 21.4, g, D); leg(24, 17, 27, 19, 29, g, D);
  flesh([[4, 17, 2.8], [8.6, 15.6, 5], [13.4, 15.8, 4.8], [17, 16.4, 3.2]], { base: '#e6cfa2', back: '#f6e9c8', belly: '#cfae78', bellyAt: 0.45 });
  for (const x of [5.6, 8.6, 11.6, 14.4]) line(x + 0.6, 11.6 + Math.abs(x - 10) * 0.25, x - 0.4, 19, '#c4a06c');
  flesh([[19, 15.8, 2.7], [23, 15, 2.9]], { base: '#e2c48e', back: '#f2dfb4' }, { seam: true });
  voval(29, 14, 4.8, 4.5, { base: '#c0702c', back: '#d88c44', belly: '#9c5426' }, { seam: true }); px(30, 13, '#5a2c1a'); px(27, 10, '#f0b878'); px(28, 10, '#f0b878');
  line(33, 15.6, 35.4, 16, '#7a3a1e'); line(32.4, 17.4, 35, 18, '#7a3a1e');
  for (let k = 0; k < 6; k++) { px(Math.round(31 + k * 1.1), 9 - Math.round(Math.sin(k * 0.6) * 3), k % 2 ? L : '#e8c890'); px(Math.round(29 + k * 0.9), 8 - Math.round(k * 0.9), k % 2 ? L : '#e8c890'); }   // las antenas, como un collar de cuentas
  leg(20, 17.6, 18, 20.4, 17.6, g, L, D); leg(22.6, 17.4, 24.6, 20.4, 25.6, g, L, D); leg(24.4, 16.6, 29, 20, 31, g, L, D);
}

function bee() {
  const L = '#3a2616';
  leg(20, 19, 17, 21, 17, 25, L); leg(24, 19, 26, 21.6, 25, 25, L); leg(16.6, 19, 13, 21.4, 12, 25, L);
  flesh([[4, 18.4, 1.4], [8, 17.2, 4], [13, 15.6, 5], [16, 14.8, 4.2]], { base: '#f0bc38', back: '#f8cc50', belly: '#d2922a', bellyAt: 0.45 });
  for (const x of [5, 9, 13]) line(x + 1, 11.4 + Math.abs(x - 12) * 0.36, x - 0.4, 21 - Math.abs(x - 12) * 0.2, '#46301e', 2);
  flesh([[19, 14, 4.4], [23, 14, 4.2]], { base: '#d29a42', back: '#eabb62', belly: '#9c6a30' }, { seam: true, fur: { n: 0.3, e: 1.2, s: 1.2 } });
  voval(28.6, 14.6, 3.6, 4, { base: '#5a3e28', back: '#7a5838' }, { seam: true }); voval(29.4, 14.4, 1.7, 2.8, '#2a1c16'); px(29, 12, '#fff4e0'); line(30, 10.8, 32, 7.6, L); line(32, 7.6, 35.4, 8.8, L); line(28.6, 10.8, 30, 6.6, L); line(30, 6.6, 33, 6, L);
  glass([[20, 9.8], [16, 8.6], [9, 8.4], [6.6, 10.4], [9, 12.4], [16, 12]]); glass([[22, 10], [17, 3.4], [10, 0.8], [5.6, 2], [6.6, 5.6], [13, 9.4]], [[20, 9, 8, 3], [18, 9, 10, 7]]);
  leg(19, 18.4, 15.4, 21, 14.4, 25, '#6e4a2c', L, 0); voval(15.4, 22, 1.7, 2, '#f2a62e');   // la bolita de polen en la pata
}

function dragonfly() {
  const A = { base: '#3f9aa0', back: '#66c4b8', belly: '#2c6f80' };
  glass([[25, 11.6], [21, 5], [13, 0.8], [9, 1.6], [10.6, 5], [18, 10]], [[23, 10, 12, 3]]); glass([[24, 12], [17, 6.6], [7, 5], [4, 7.4], [8, 10], [17, 12.6]], [[22, 11.4, 7, 7.6]]);
  flesh([[1.4, 17, 1.3], [10, 16, 1.3], [18, 14.6, 1.7], [22, 14, 2.2]], A); for (const x of [4, 8, 12, 16]) line(x, 14.6, x - 0.3, 17.4, '#24505e');
  leg(25, 16, 24, 18.6, 26, 21.4, '#24404a'); leg(28, 16, 28.6, 18.6, 30.6, 20.4, '#24404a');
  flesh([[24, 13.6, 3.4], [28, 13.4, 3.4]], A, { seam: true }); line(25, 11.6, 27, 15.4, '#24505e');
  voval(32.4, 13.4, 3, 3, '#3f8a7a', { seam: true }); voval(32.8, 12.4, 2.5, 2.6, { base: '#2f7f8c', back: '#7fd0c4' }); px(32, 11, '#e6fff4');
}

function nymph() {                                                          // la cría de la libélula, con la mandíbula que dispara a medio sacar
  const A = { base: '#8c7a48', back: '#b09a60', belly: '#5e4e2c' }, D = '#4c3f24';
  line(4, 14, 0.8, 11.6, D); line(3.6, 15, 0.4, 15.4, D); line(4, 16, 0.8, 19, D);                                                       // las tres puntas de la cola
  leg(18, 17, 14.6, 19.6, 13, 24, D); leg(21, 17, 20.6, 20.4, 19.6, 24.4, D); leg(25, 17, 27.4, 20, 27, 24.2, D);
  flesh([[4.4, 15, 1.7], [9, 14.6, 3.6], [14, 14.2, 4], [18.6, 14, 3]], A, { seam: true }); for (const x of [7.4, 10.4, 13.4, 16]) line(x, 11, x - 0.5, 17.6, D);
  flesh([[19.6, 13.6, 3.3], [25.4, 13.6, 3]], A, { seam: true }); sheet([[23.4, 10.6], [14.6, 8.8], [13, 10.6], [20, 12.6]], (x, y, d) => (d < 0.8 ? D : '#a08a54'));   // los estuches de las alas
  voval(30, 13.4, 3.4, 3.1, { base: '#7e6a3e', back: '#a48e58' }, { seam: true }); eye(31.8, 11.8, 1.7, '#241c10');
  line(30, 17, 34.6, 18, '#d8c48a'); line(34.6, 18, 38, 16.2, '#d8c48a'); px(38, 15, '#f0e2b0');
}

function krill() {
  const B = { base: '#ec8f7e', back: '#d86a62', belly: '#fbc4ac', backAt: -0.3, bellyAt: 0.35 }, D = '#c0605a';
  for (let k = 0; k < 5; k++) { const x = 11 + k * 2.6; line(x, 15 + k * 0.1, x - 2, 20, D); px(Math.round(x) - 3, 20, '#fbc4ac'); }   // los remos de la panza
  for (let k = 0; k < 5; k++) { const x = 24 + k * 1.7; line(x, 16, x + 1.4, 19, '#f4a894'); line(x + 1.4, 19, x - 1, 22, D); }          // las patitas con pelos que cuelan
  sheet([[6, 12.4], [0.6, 8], [1, 11.4], [0, 14], [1.6, 17.4], [6, 14.6]], (x, y, d) => (d < 0.8 ? D : '#f4a894'));                       // el abanico de la cola
  flesh([[6, 13.4, 1.7], [10, 12.2, 2.4], [15, 11.6, 2.9], [21, 12, 3.4], [26, 12.8, 3.6], [31, 12.4, 2.4], [34, 11, 0.8]], B);
  for (const x of [8.6, 11.4, 14.2, 17, 19.8]) line(x + 0.6, 9.6, x - 0.6, 14.4, D);
  line(22, 9, 23, 15, D); voval(25, 14, 1.8, 1.4, '#a8c05a');                // la panza, verde del plancton que comió
  eye(31.4, 13, 1.6, '#1c1218'); line(33, 11, 36, 6.6, D); line(33, 12.4, 36, 11, D); line(34, 13, 36, 15.6, '#f4a894');
}

// La isoca, doblada en C: gorda, blanca, con la cabeza marrón y las seis patitas adelante.
function isoca() {
  const A = { base: '#f0e2c4', back: '#fffaec', belly: '#d2bd94' }, D = '#8a5a34';
  flesh([[6.6, 21, 3.2], [7.4, 15.4, 4.4], [12, 10.6, 5], [18.6, 9.4, 5.2], [25, 11.6, 4.8]], A, { seam: true });
  voval(6.8, 21.6, 3.2, 3.4, { base: '#a89a86', back: '#c4b69e', belly: '#7e7262' });                                                        // la cola, oscura de tierra
  for (const [x0, y0, x1, y1] of [[7, 11, 11, 16.4], [11.6, 6.4, 13, 14.6], [16.6, 4.8, 16.8, 13.8], [21.6, 5.2, 20.6, 14]]) line(x0, y0, x1, y1, '#c9b48a');
  for (const x of [19.4, 22.4, 25.4]) leg(x, 15, x + 1.6, 18.4, x - 0.6, 21.4, D);
  voval(30.4, 14, 4, 4.2, { base: '#b0622c', back: '#d8894a', belly: '#7a3c18' }, { seam: true }); eye(32, 13, 1.2, '#1c1008'); line(32.6, 17, 35.4, 18.8, '#5a2a10', 2); line(33, 11, 36.4, 10, D);
}
// La lombriz: rosada, en curva, con sus anillos y el cinto claro de la que ya es grande.
function worm() {
  const S = [[5, 22, 1.7], [8.4, 24, 2.3], [12.4, 24, 2.7], [16, 21.4, 2.9], [18.6, 17.4, 3], [21.6, 13.8, 3.1], [25.6, 12.2, 3], [29.4, 13.6, 2.7], [32.4, 16.8, 2.2]];
  flesh(S, { base: '#cc7e72', back: '#e8a698', belly: '#f0c0b0' }, { seam: true });
  for (let k = 1; k < S.length; k++) for (const u of [0.25, 0.75]) { const [a, b, r] = S[k - 1], [c, d, q] = S[k], x = a + (c - a) * u, y = b + (d - b) * u, w = r + (q - r) * u, h = Math.hypot(c - a, d - b), nx = -(d - b) / h, ny = (c - a) / h; line(x - nx * w * 0.8, y - ny * w * 0.8, x + nx * w * 0.8, y + ny * w * 0.8, '#a85e54'); }
  voval(23.6, 12.8, 3, 3.5, { base: '#f0b49c', back: '#ffd6c2', belly: '#d89884' }, { seam: true }); px(33, 18, '#7a3c36'); px(34, 18, '#7a3c36');
}
// El bicho torito macho: negro lustroso, con el cuerno largo que se curva para atrás.
function torito() {
  const A = { base: '#3c2a24', back: '#6e5044', belly: '#1c1310' }, D = '#2a1c16';
  for (const [x, k] of [[11, 7.6], [18, 17], [25, 26.6]]) leg(x, 20, k, 22.4, k - 1.4, 26, D);
  flesh([[7.6, 16.4, 5.2], [13, 15, 6.6], [18.6, 15.4, 6]], A, { seam: true }); line(6, 14.6, 20, 11.8, '#1c1310'); line(9, 11.4, 15, 9.8, '#a88672');
  flesh([[23, 15.6, 5.4], [27, 16.6, 4]], A, { seam: true }); line(22.4, 10.8, 25, 7, D, 2); line(25, 7, 27.6, 7.4, D, 2);
  voval(31.4, 18, 3, 2.8, A, { seam: true }); eye(32.4, 17.2, 1.2, '#0c0806');
  line(33, 16.6, 36, 12, '#4a342c', 2); line(36, 12, 35.6, 6.6, '#4a342c', 2); line(35.6, 6.6, 32.6, 3.6, '#6e5044', 2);
}

// Araña de jardín de arriba: la panza redonda con su cruz de pintas, la cabeza y ocho patas con anillos.
function spider() {
  const L = '#a8683a', D = '#6a3c24';
  for (const m of [-1, 1]) for (const [x0, y0, kx, ky, x1, y1] of [[2, 19, 9, 13.6, 13, 6], [2.6, 20, 12, 18, 17.4, 14], [2.6, 21.4, 11, 22.6, 15, 27], [1.8, 22.6, 6, 25, 6.6, 28]]) {
    line(20 + m * x0, y0, 20 + m * kx, ky, L, 2); line(20 + m * kx, ky, 20 + m * x1, y1, D);
    px(Math.round(20 + m * (x0 + kx) / 2), Math.round((y0 + ky) / 2), '#e0b07a'); px(Math.round(20 + m * (kx + x1) / 2), Math.round((ky + y1) / 2), '#e0b07a'); px(Math.round(20 + m * kx), Math.round(ky), '#e0b07a');
  }
  voval(20, 21.6, 3.6, 3.8, { base: '#94603a', back: '#b88050', belly: '#6e4228' }, { seam: true });
  voval(20, 11, 7.4, 8.4, { base: '#cc7434', back: '#e8954c', belly: '#93481f', bellyAt: 0.5 }, { seam: true, fur: { n: 0.12, e: 0.4, s: 2 } });
  for (const [x, y] of [[20, 5], [20, 6], [20, 7], [19, 8], [20, 8], [20, 9], [17, 9], [18, 9], [22, 9], [23, 9], [19, 9], [21, 9], [20, 10], [20, 11], [20, 13], [20, 15]]) px(x, y, '#fff6e2');   // la cruz
  for (const m of [-1, 1]) for (const [u, y] of [[4, 11], [3, 13], [2, 15]]) px(20 + m * u, y, '#7a3a1c');
  px(18, 24, '#1c100c'); px(21, 24, '#1c100c'); px(19, 25, '#fff4e0'); line(18, 25.6, 17.6, 28, '#94603a'); line(22, 25.6, 22.4, 28, '#94603a');
}

// Las crías: la ninfa del saltamontes, más clara, sin alas y de cabeza grande, y la larva del escarabajo, blanda y con la cabeza dura.
const HOPY = { ...HOP, body: '#90c850', back: '#b0dc6c', belly: '#e0e4a0', wing: '#90c850', head: '#a4d060', leg: '#c0e680', legD: '#84b84a', line: '#689e3a' };
function beetleKid() {
  for (const x of [22, 25.4, 28.6]) leg(x, 20, x + 1.4, 22.4, x + 0.6, 26, '#b8844a', '#8a5a34', 0);
  const S = [[5.6, 19.4, 2.2], [9.4, 18.6, 3.2], [13.6, 18, 3.8], [18, 17.6, 4.2], [22.4, 17.8, 4.2], [26.6, 18, 3.8]];
  flesh(S, { base: '#f4e8c4', back: '#fffaec', belly: '#d6c08e', bellyAt: 0.45 }, { seam: true });
  for (let k = 1; k < S.length; k++) { const x = (S[k][0] + S[k - 1][0]) / 2, y = (S[k][1] + S[k - 1][1]) / 2, r = S[k - 1][2] * 0.8; line(x, y - r, x + 0.5, y + r, '#cbb27c'); }
  voval(31.6, 18.2, 3, 3, { base: '#a8642e', back: '#c88444', belly: '#6e3a1c' }, { seam: true }); eye(32.4, 17.2, 0.9, '#1c120c');
  line(34, 20, 36.4, 21.4, '#5a3018'); line(34, 21, 35.6, 23, '#5a3018');
}
export const BUGS = { beetleKid, hopperKid: () => hopper(HOPY), butterfly: () => butterfly(BUTTERFLIES[0]), hopper: () => hopper(HOP), cricket: () => hopper(CRI, true), fly, mosquito, wriggler, wrigglerPupa, maggot, maggotPupa, beetle, caterpillar, ant, termite, bee, dragonfly, nymph, isoca, torito, worm, krill, spider, ...TADS };
export const bugPortrait = id => bake({ q: 0, t: 0 }, id, 41, 29, BUGS[id]);
