// El renacuajo de cerca, para la ficha: un dibujo por etapa, de costado, como nada. Los colores son los de tadAbove (from-above.js).
// tadpole0: recién salido, con las branquias afuera. tadpole1: cabezón con cola. tadpole2: con patas de atrás. tadpole3: con las cuatro y la cola corta.
import { flesh, voval, limb } from './flesh.js?v=887';
import { line, px, put } from './rig-kit.js?v=887';
import { tones } from './pixel-light.js?v=887';

// La cola: el músculo en el medio y, arriba y abajo, la aleta finita que deja pasar la luz.
// x0: dónde nace; n: el largo; h: la media altura de la aleta; m: la del músculo; bend: cuánto se curva.
function tail(x0, y0, n, h, m, bend, C) {
  const M = tones(C.base), F = tones(C.web);
  for (let i = 0; i < n; i++) {
    const u = i / n, y = y0 + Math.sin(u * 4.4) * bend * u, a = h * Math.sin(Math.PI * Math.min(1, 0.2 + 0.8 * u)) ** 0.8, b = Math.max(0.4, m * (1 - u));
    for (let j = Math.floor(-a); j <= Math.ceil(a); j++) {
      const d = Math.abs(j + 0.5); if (d > a) continue;
      put(x0 - i, Math.round(y) + j, d < b ? M[j < 0 ? 4 : 2] : (i + j * 2) % 5 === 0 ? F[2] : F[j < 0 ? 4 : 3]);   // con sus venitas
    }
  }
}
const eye = (x, y, r, ring) => { voval(x, y, r, r, ring); voval(x, y, r * 0.62, r * 0.7, '#17110d'); px(Math.floor(x - r * 0.35), Math.floor(y - r * 0.5), '#fff6e4'); };

function hatchling() {
  const C = { base: '#3a3228', web: '#8f8468' };
  tail(22, 15, 17, 2.6, 1.2, 1.6, C);
  flesh([[23, 15, 2.4], [27, 14.8, 3.2], [30, 15, 2.7]], { base: C.base, back: '#4c4236', belly: '#6e6250', bellyAt: 0.45 });
  for (const [a, b, c, d] of [[25, 15, 21, 10], [25, 16, 20, 13], [25, 17, 21, 20]]) { line(a, b, c, d, '#b8604c'); px(c - 1, d + 1, '#e09a80'); px(c + 1, d - 1, '#e09a80'); px(c, d + 1, '#cf7c64'); }   // las branquias, como plumitas
  px(30, 14, '#0f0c0a'); px(31, 14, '#0f0c0a'); px(30, 13, '#d8ccb0'); line(32, 16.4, 31, 17, '#1f1a14');
}
function bighead() {
  const C = { base: '#54442e', web: '#a8966c' };
  tail(21, 14, 20, 4.6, 2.1, 2.2, C);
  flesh([[20, 14.4, 4], [25, 14.4, 6.2], [30, 14.8, 5]], { base: C.base, back: '#40331f', belly: '#8f7c58', backAt: -0.35, bellyAt: 0.45 }, { fur: { n: 0.12, e: 0, s: 2 } });
  for (const [x, y] of [[21, 12], [24, 10], [27, 11], [23, 15], [29, 9]]) px(x, y, '#a8843e');
  eye(30.6, 12.4, 1.9, '#d0a048'); line(33, 17, 35, 16, '#2a2014'); line(22, 17.4, 23, 18.4, '#2f2517');   // la boquita y el agujerito por donde larga el agua
}
function hindLegs() {
  const C = { base: '#7c6638', web: '#c0a86c' };
  limb(17, 17, 13, 21, 2, 1.6, '#5e4c28'); line(13, 21, 17, 24, '#5e4c28', 1); line(17, 24, 19.6, 24, '#5e4c28');   // la pata del otro lado
  tail(18, 13, 17, 5, 2.4, 2, C);
  flesh([[17, 13.6, 4.4], [23, 13.4, 7], [29, 14, 6]], { base: C.base, back: '#5c4a28', belly: '#cdb882', backAt: -0.35, bellyAt: 0.42 }, { seam: true, fur: { n: 0.14, e: 0, s: 2.2 } });
  for (const [x, y] of [[17, 11], [18, 11], [21, 9], [22, 9], [25, 10], [20, 13], [24, 13], [27, 8], [28, 8], [23, 6]]) px(x, y, '#d8ac50');
  eye(30, 11, 2.3, '#e0b04c'); line(33, 17, 35, 15.6, '#3a2c16'); line(30, 18, 33, 17, '#3a2c16');
  limb(18, 17, 15.4, 22, 3, 2, '#8c7440', 0, true); limb(15.4, 22, 20, 25.4, 2, 1.4, '#8c7440'); line(20, 25.4, 23.6, 25.4, '#a88c50'); px(23, 24, '#a88c50'); px(22, 26, '#a88c50');
}
function fourLegs() {
  const G = '#7c9040', D = '#5b6c2e';
  tail(11, 19, 9, 2.8, 1.6, 0.8, { base: '#70803a', web: '#a8aa66' });
  limb(26, 19, 28, 24, 2, 1.6, D); line(28, 24, 31, 26, D);
  flesh([[11, 19.4, 3.8], [17, 16.6, 6], [24, 14.6, 6.2], [29, 14, 4.8]], { base: G, back: '#637832', belly: '#dcd8a4', backAt: -0.4, bellyAt: 0.4 }, { seam: true, fur: { n: 0.1, e: 0, s: 2.4 } });
  line(12, 15.6, 25, 9.6, '#b8b45c');                                    // el pliegue del lomo, que ya es de rana
  for (const [x, y] of [[15, 17], [16, 17], [19, 14], [20, 14], [20, 18], [23, 13], [24, 17]]) px(x, y, '#4c5c26');
  voval(28.6, 9.6, 2.8, 2.6, { base: G, back: '#637832' }, { seam: true }); eye(29.2, 9.8, 2, '#e8bc50');
  line(28, 16.4, 33.4, 15, '#42501f'); line(31, 13, 32, 13, '#42501f');
  limb(14, 20, 20, 22, 4, 3, G, 0, true); limb(20, 22, 12, 26, 2.4, 1.6, G); line(12, 26, 17.6, 27, '#93a84e'); px(16, 26, '#93a84e');
  limb(24, 19, 24.6, 23.6, 2.6, 2, G, 0, true); limb(24.6, 23.6, 27, 26.4, 2, 1.4, G); line(27, 26.6, 30, 26.6, '#93a84e'); px(29, 25, '#93a84e');
}
export const TADS = { tadpole: bighead, tadpole0: hatchling, tadpole1: bighead, tadpole2: hindLegs, tadpole3: fourLegs };
