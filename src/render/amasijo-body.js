// El cuerpo del Amasijo: el alien que mutó (world/mutagen.js). Un alien es finito y prolijo; a este se le aflojaron los huesos y quedó una masa blanda, ancha abajo y con dos brazos que
// se le estiran. Se le ve lo de adentro: las venas por donde corre todo, como en el moho de verdad, burbujas, y un núcleo prendido. Lo que queda del alien: el color de la piel, los ojos
// negros almendrados (uno se le corrió para abajo) y las dos antenas con la luz en la punta. Del Mutágeno: los bultos rosados. Cuando usa la mente (B.glow) el cerebro se le enciende
// a través de la piel. Seco, se pone gris y se cuartea. Medidas en puntos; un alien mide 21.
import { R, px } from './rig-kit.js?v=717';
import { flesh, limb, voval } from './flesh.js?v=717';
import { mix, shade, rot } from './body.js?v=717';
import { hurt } from './hurt-now.js?v=717';
import { folkPoses, lerp } from './folk-acts.js?v=717';

const GOO = { n: 0.1, e: 0.5, s: 5 }, CRUST = { n: 0.6, e: 0.8, s: 2 };
const crusty = P => (P.lit ?? 0) % 20 >= 10, mindOn = P => (P.lit ?? 0) % 10, dull = (P, c) => (crusty(P) ? mix(c, '#7a7470', 0.55) : c), fur = P => (crusty(P) ? CRUST : GOO);

// ---- los brazos y las patas: la misma masa, estirada ----
function hand(P, x, y, a, near, open) {
  const C = P.col, k = P.k ?? 1, c = dull(P, near ? C.hand : C.farHand), b = near ? 0 : -0.5, ca = Math.cos(a), sa = Math.sin(a), at = (u, v) => [x + (ca * u - sa * v) * k, y + (sa * u + ca * v) * k], w = open ? 1.35 : 1, l = open ? 6.8 : 5.4;
  for (const [v, m] of [[-2.6, 0.9], [0, 1.1], [2.6, 0.92]]) { const [p, q] = at(l * m, v * w); limb(...at(1, v * 0.7), p, q, 3.6 * k, 2.8 * k, c, b); voval(p, q, 1.5 * k, 1.4 * k, { base: near ? dull(P, C.tip) : c }); }   // tres dedos de punta redonda, como los de los suyos
  voval(x, y, 4.2 * k, 3.8 * k, c, { seam: near }); if (near) px(Math.round(x - 1), Math.round(y - 2 * k), C.shine);
}
function arm(P, L, J, near, hx, hy, kx, ky, ex, ey, fx, fy) {
  const C = P.col, k = P.k ?? 1, a = L.hand ?? Math.atan2(fy - ey, fx - ex), skin = dull(P, near ? C.limb : C.far), c = { base: skin, back: near ? dull(P, C.back) : skin, belly: shade(skin, 0.9), backAt: -0.55 }, b = near ? 0 : -0.45;
  flesh([[hx, hy, 6.4 * k], [lerp(hx, kx, 0.6), lerp(hy, ky, 0.6), 4.7 * k], [kx, ky, 3.8 * k], [lerp(kx, ex, 0.55), lerp(ky, ey, 0.55), 3.2 * k], [ex, ey, 3.3 * k]], c, { bias: b, fur: fur(P), u: 5, seam: near });   // sin codo: una sola curva
  if (near) { limb(lerp(hx, kx, 0.35), lerp(hy, ky, 0.35), lerp(kx, ex, 0.2), lerp(ky, ey, 0.2), 1.1 * k, 0.9 * k, mindOn(P) > 2 ? C.glow : C.vein, 0); limb(lerp(kx, ex, 0.2), lerp(ky, ey, 0.2), ex, ey, 0.9 * k, 0.7 * k, mindOn(P) > 2 ? C.glow : C.vein, 0); }
  if (near && !crusty(P)) { const X = lerp(kx, ex, 0.3), Y = lerp(ky, ey, 0.3); limb(X, Y + 2 * k, X, Y + (4.4 + J.x * 0) * k, 1.8 * k, 1 * k, skin, 0); }   // una gota que cuelga
  hand(P, ex + ca(a) * 2 * k, ey + Math.sin(a) * 2 * k, a, near, L.hand != null && L.hand < 0.2);
}
const ca = Math.cos;
function foot(P, L, J, near, hx, hy, kx, ky, ex, ey, fx, fy) {
  const C = P.col, k = P.k ?? 1, b = near ? 0 : -0.45, skin = dull(P, near ? C.limb : C.far), c = { base: skin, back: skin, belly: shade(skin, 0.88) };
  flesh([[hx, hy, 7.6 * k], [kx, ky, 6.2 * k], [fx, fy - 4 * k, 5.4 * k]], c, { bias: b, fur: fur(P), u: 9, seam: near });
  flesh([[fx - 4 * k, fy - 2 * k, 2.2 * k], [fx + 1.4 * k, fy - 2.8 * k, 3 * k], [fx + 7 * k, fy - 1.7 * k, 1.9 * k]], c, { bias: b, fur: fur(P), u: 2 });   // el pie se le derrama
}

// ---- la masa ----
function skirt(B, P) {                                                       // lo que arrastra, detrás del cuerpo
  P.lit = B.glow ?? 0; const k = P.k ?? 1, c = P.col, [x, y] = B.spine[0], [u, v] = B.spine[1], base = dull(P, c.base), low = Math.min(-3.4 * k, y * 0.34);
  flesh([[x - 11 * k, low + 1 * k, 3 * k], [x - 5 * k, low - 2 * k, 6 * k], [x + 4 * k, low - 1.6 * k, 5.6 * k], [x + 9 * k, low + 1.2 * k, 2.8 * k]], { base: shade(base, 0.9), back: base, belly: shade(base, 0.76) }, { fur: fur(P), u: 3 });
  flesh([[x - 6 * k, y + 1 * k, 7 * k], [lerp(x, u, 0.8) - 5.4 * k, v - 1 * k, 7 * k]], { base, back: dull(P, c.back), belly: base, backAt: -0.4 }, { fur: fur(P), u: 8 });     // el lomo, que se le cae para atrás
}
const LUMPS = [[0.95, -8, 1.6, 2], [0.5, -10.4, 0.8, 1.6], [0.12, 7.6, 2, 1.5]], BUBBLES = [[0.75, 5.6, -1, 1.7], [0.3, -4.6, 2, 2.1], [0.5, 8, 2.6, 1.1], [0.05, 2.6, 3, 1.4], [0.9, -2, -2.6, 1.2]];
function over(B, P) {
  const k = P.k ?? 1, c = P.col, [x, y] = B.spine[3], [u, v] = B.spine[0], H = hurt()?.hole, free = (X, Y, r) => !(H && Math.hypot((X - H[0]) / (H[2] + r), (Y - H[1]) / (H[3] + r)) < 1.1), at = (f, dx, dy) => [lerp(u, x, f) + dx * k, lerp(v, y, f) + dy * k], dry = crusty(P), lit = mindOn(P);
  { const [X, Y] = at(0.42, 1.4, 1); if (free(X, Y, 5 * k)) {
    voval(X, Y, 6.8 * k, 6 * k, { base: dull(P, c.inner), back: dull(P, c.innerBack), belly: dull(P, c.inner) });                                         // lo de adentro, que se trasluce
    if (P.lit >= 20) { limb(X - 4 * k, Y + 2 * k, X + 3.4 * k, Y - 1.4 * k, 1.8 * k, 1.8 * k, c.bone, 0); voval(X - 4.4 * k, Y + 2.2 * k, 1.5 * k, 1.5 * k, { base: c.bone }); voval(X + 3.8 * k, Y - 1.8 * k, 1.5 * k, 1.4 * k, { base: c.bone }); limb(X - 1 * k, Y + 3.6 * k, X + 3 * k, Y + 3 * k, 1.3 * k, 1 * k, c.bone, 0); }   // el hueso de lo que se está comiendo
    else { voval(X, Y, 3.4 * k, 3 * k, { base: dry ? '#6c6a70' : lit > 1 ? c.glow : c.core }); voval(X - 0.6 * k, Y - 0.7 * k, 1.5 * k, 1.2 * k, { base: dry ? '#8a8890' : lit > 1 ? '#f2fffc' : c.glow }); }       // el núcleo
  } }
  const V = dry ? c.crack : lit > 2 ? c.glow : c.vein, net = [[0.45, 7, 0], [0.7, 9, -1], [0.95, 6.6, -2]], net2 = [[0.35, -4.6, 1], [0.6, -7.6, 0], [0.95, -4.4, -1]], net3 = [[0.3, 2, 6.4], [0.05, 5.6, 5], [-0.2, 8, 6]], net4 = [[0.3, -1.6, 6.6], [0, -5, 5.6], [-0.2, -9, 6]];
  for (const N of [net, net2, net3, net4]) { limb(...at(...N[0]), ...at(...N[1]), 1.3 * k, 1 * k, V, 0); limb(...at(...N[1]), ...at(...N[2]), 1 * k, 0.7 * k, V, 0); const [f, p, q] = N[1]; limb(...at(f, p, q), ...at(f - 0.14, p * 1.24, q + 1.6), 0.8 * k, 0.6 * k, V, 0); }   // las venas, que se abren en ramas
  if (!dry) for (const [f, dx, dy, s] of BUBBLES) { const [X, Y] = at(f, dx, dy + B.breathe * 2); if (!free(X, Y, s * k)) continue; voval(X, Y, s * k, s * k, { base: c.bubble }); px(Math.round(X - s * 0.4), Math.round(Y - s * 0.5), c.shine); }
  for (const [f, dx, dy, s] of LUMPS) { const [X, Y] = at(f, dx, dy); if (!free(X, Y, s * k)) continue; voval(X, Y, s * 1.3 * k, s * k, { base: c.spot }); voval(X - 0.2 * k, Y - 0.3 * k, s * 0.7 * k, s * 0.5 * k, { base: c.rose }); }
  if (!dry) for (const [f, dx, dy, n] of [[1.02, -5.4, -6, 3], [0.8, -9, -4, 2], [0.95, 3, -5.6, 2]]) { const [X, Y] = at(f, dx, dy); if (free(X, Y, 2)) R(Math.round(X), Math.round(Y), n, 1, c.shine); }   // el brillo de lo mojado
}

// ---- la cabeza: un bulto de la misma masa ----
function antenna(at, k, c, far, lit, dry) {
  const S = far ? [[2, -6], [6, -10], [9.6, -12.4]] : [[-1.6, -6.4], [-3, -11.6], [0.6, -15]], col = far ? c.farHand : c.hand, [x, y] = at(...S[2]);
  limb(...at(...S[0]), ...at(...S[1]), 2.4 * k, 1.8 * k, dry ? '#6c6664' : col, far ? -0.4 : 0); limb(...at(...S[1]), x, y, 1.8 * k, 1.2 * k, dry ? '#6c6664' : col, far ? -0.4 : 0);
  if (lit > 1) voval(x, y, 3 * k, 2.8 * k, { base: c.halo }); voval(x, y, 1.9 * k, 1.8 * k, { base: dry ? '#8a8890' : c.glow }); if (!dry) R(Math.round(x - 0.5), Math.round(y - 1), lit > 1 ? 2 : 1, 1, '#ffffff');
}
function eye(at, k, c, u, v, a, b, shut, skin) {                             // negro, almendrado y torcido
  const [x, y] = at(u, v), [p, q] = at(u - a, v + b), [r, s] = at(u + a, v - b); if (shut) { limb(p, q, r, s, 1.3 * k, 1 * k, shade(skin, 0.6), 0); return; }
  flesh([[p, q, 1.1 * k], [x, y, 2.3 * k], [r, s, 1 * k]], { base: '#17131f', back: '#2c2540', belly: '#17131f' }, { fur: { n: 0, e: 0, s: 3 } }); R(Math.round(x), Math.round(y - 1.2 * k), 2, 1, '#e8fffb'); px(Math.round(x - 1.4 * k), Math.round(y + 0.6 * k), c.glow);
}
function head(B, P, x, y, a) {
  const c = P.col, k = P.k ?? 1, g = Math.max(0, B.gape), at = (u, v, h = 0.7) => { const [p, q] = rot(a * h, u * k, v * k); return [x + p, y + q]; }, base = dull(P, c.base), dry = crusty(P), lit = mindOn(P), skin = { base, back: dull(P, c.back), belly: base, backAt: -0.6 };
  antenna(at, k, c, true, lit, dry);
  flesh([[...at(-4.4, -1), 5.4 * k], [...at(0, -2.6), 6.8 * k], [...at(3.4, 0), 5.2 * k]], skin, { fur: fur(P), seam: true, u: 3 });
  flesh([[...at(-1, 3.4 + g * 1.4), 4.6 * k], [...at(3.8, 3.8 + g * 2.4), 3.4 * k]], { base, back: base, belly: shade(base, 0.9) }, { fur: fur(P), u: 6 });                     // el mentón, que se le escurre
  if (lit > 1 && !dry) { const [u, v] = at(-1.8, -5); voval(u, v, 4.6 * k, 2.9 * k, { base: c.glow }); for (const [p, q, r, s] of [[-5, -5, -2.4, -6], [-2, -4.2, 0.6, -5.8], [0.8, -4.4, 2, -5.6]]) limb(...at(p, q), ...at(r, s), 1 * k, 0.9 * k, lit > 2 ? '#ffffff' : c.vein, 0); }   // el cerebro, encendido a través de la piel
  else { limb(...at(-5.4, -4.4), ...at(-1.6, -6.6), 1 * k, 0.8 * k, dry ? c.crack : c.vein, 0); limb(...at(-1.6, -6.6), ...at(1.6, -6), 0.9 * k, 0.6 * k, dry ? c.crack : c.vein, 0); }
  if (g > 0.08) {                                                            // no tiene boca: la masa se le abre, con hilos de baba de un lado al otro
    const [u, v] = at(4, 3.4 + g * 0.8); voval(u, v, 2.9 * k, (0.7 + g * 2.8) * k, { base: '#33203e' }); if (g > 0.35) for (const d of [-1.3, 0.2, 1.5]) limb(u + d * k, v - g * 2.5 * k, u + (d + 0.3) * k, v + g * 2.4 * k, 0.8 * k, 0.8 * k, c.bubble, 0);
  } else { limb(...at(2.4, 3.6), ...at(5.4, 3.2), 1 * k, 0.8 * k, shade(base, 0.7), 0); }
  eye(at, k, c, -0.6, 0.6, 2.5, -1.1, B.shut || dry, base); eye(at, k, c, 5, -1, 1.7, -1.2, B.shut || dry, base);                                                      // el de este lado, más grande y corrido para abajo
  { const [u, v] = at(-5.6, 1.8); voval(u, v, 1.9 * k, 1.6 * k, { base: c.spot }); voval(u - 0.2 * k, v - 0.3 * k, 1 * k, 0.8 * k, { base: c.rose }); }
  if (!dry) R(Math.round(at(-2.4, -8)[0]), Math.round(at(-2.4, -8)[1]), 3, 1, c.shine);
  antenna(at, k, c, false, lit, dry);
}
head.snout = [3, 2.4, 3.4, 4, 3.4];

// { legs, pal } vienen de beasts.js, que es quien lo pone en su lista.
const POSE = folkPoses([9, 13], { stand: { head: [4.4, -4.4] }, walk: { head: [5, -4] }, run: { h: 0.82, f: 0.76, head: [6, -3] }, alert: { head: [4, -5.4] }, guard: { head: [5, -4] }, smash: { head: [5, -4] }, roar: { head: [3, -5.6] }, look: { head: [5, -3.4] }, gaze: { head: [5, -4] }, eat: { head: [4, 0] }, drink: { head: [6, 3] }, sleep: { h: 0.42, f: 0.36, dx: [-4, 5], head: [4, 2] }, lie: { h: 0.44, f: 0.5, dx: [-3, 1], fx: [4, 0], head: [4, -1] } });
Object.assign(POSE, { mind: { ...POSE.guard, h: 1.04, f: 1.04 }, curl: { ...POSE.sleep, h: 0.46, f: 0.42, dx: [-3, 1], head: [2, 2] }, stars: { ...POSE.roar }, engulf: { ...POSE.eat, h: 0.6, f: 0.46 } });
export const amasijoDef = ({ legs, pal }) => ({
  W: 116, H: 76, hipX: -1.2, shX: 1.8, hipH: 14, shH: 28, r: [10.6, 11.4, 10.4, 8.8], bk: [0, 0.02, 0.04, 0.04], neck: [3, -2], neckR: 7, headR: 6.4, fur: GOO,
  legs: legs(-1.2, 1.8, { a: 7.4, b: 6.6, c: 2.4, w: 9, w2: 8, paw: 9, m: 12, dy: 1 }, { a: 12.6, b: 12.4, c: 2.4, w: 9, w2: 7, paw: 8, m: 12, dy: 1 }).map(L => ({ ...L, dx: L.near ? (L.front ? -3.4 : -4) : (L.front ? 5.6 : 5), draw: L.front ? arm : foot })),
  gaits: { walk: { duty: 0.74, offs: [0, 0.5, 0.5, 0], stride: 7, lift: 1, bob: 2.4 }, run: { duty: 0.6, offs: [0, 0.5, 0.5, 0], stride: 12, lift: 1.8, bob: 3.4 } },
  tail: { root: [-2, 0], n: 1, len: 0.4, w: [1, 1], rest: [2.2, 2.2], k: 12, grav: 10, col: (i, n, c) => c.back },
  pose: POSE, head, under: skirt, over, neckCol: { bellyAt: 0.8 },
  pal: skin => { const c = mix(skin, '#6f62b8', 0.42); return pal(c, { back: mix(c, '#3c3470', 0.34), belly: mix(c, '#d8f4ec', 0.16), bellyAt: 0.45, limb: mix(c, '#ffffff', 0.04), limb2: c, far: shade(c, 0.68), paw: c, farPaw: shade(c, 0.62), hand: mix(c, skin, 0.35), farHand: shade(mix(c, skin, 0.3), 0.68), tip: mix(skin, '#e8fff8', 0.35), inner: mix(c, '#3a2c66', 0.42), innerBack: mix(c, '#3a2c66', 0.3), core: mix('#58c8c4', c, 0.25), glow: '#8ff4e6', halo: mix(c, '#8ff4e6', 0.5),
    vein: mix(c, '#c8f0e0', 0.42), bubble: mix(c, '#c8f4f0', 0.5), shine: '#eefffb', spot: '#a84a88', rose: '#f08ad0', bone: '#e6dcbc', crack: '#4e4a4c', rim: shade(c, 0.3) }); },
});
