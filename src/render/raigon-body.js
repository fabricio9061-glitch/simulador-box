// El cuerpo del Raigón: el elfo que mutó (world/mutagen.js), mitad persona y mitad árbol. El tronco es un tronco de verdad, con la corteza rajada; las piernas terminan en raíces que se
// abren en el suelo, y el brazo de este lado es una rama larga con dedos de raíz. Del elfo le queda la piel del pecho, el otro brazo, media cara, la oreja larga y los harapos de hojas que
// llevaba. El pelo se le volvió hojas y de la espalda le salen ramas con su copa. Del Mutágeno, un hueco en el pecho con savia rosada, que se enciende (B.glow, de 0 a 3) cuando chupa o se
// enfurece. Medidas en puntos; un elfo mide 21 y él, con la copa, unos 70.
import { R, px } from './rig-kit.js?v=872';
import { flesh, limb, voval } from './flesh.js?v=872';
import { mix, shade, rot } from './body.js?v=872';
import { hurt } from './hurt-now.js?v=872';
import { folkPoses, lerp } from './folk-acts.js?v=872';

const BARK = { n: 0.75, e: 0.7, s: 3.4 }, SKIN = { n: 0.2, e: 0.2, s: 3 }, LEAF = { n: 1.1, e: 2.6, s: 1.8 }, MOSS = { n: 0.8, e: 1.4, s: 1.4 };
const wood = (C, near) => ({ base: near ? C.bark : C.farBark, back: near ? C.barkHi : C.farBark, belly: near ? C.barkLow : C.farBark, backAt: -0.35, bellyAt: 0.4 });
// Las rajas de la corteza, a lo largo de un tramo.
const cracks = (C, x0, y0, x1, y1, w, k, n = 3, s = 0) => { const l = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / l, uy = (y1 - y0) / l; for (let i = 0; i < n; i++) { const v = ((i + 0.5) / n - 0.5) * 1.3 * w, a = 0.08 + ((i * 7 + s) % 5) * 0.09, b = a + 0.32 + ((i * 3 + s) % 4) * 0.08; limb(x0 + ux * l * a - uy * v, y0 + uy * l * a + ux * v, x0 + ux * l * b - uy * (v + 0.7 * k), y0 + uy * l * b + ux * (v + 0.7 * k), 1.1 * k, 0.7 * k, C.crack, 0); } };
const tuftOf = (C, x, y, r, k, far) => { flesh([[x - r * 0.5 * k, y + 0.4 * k, r * 0.72 * k], [x + r * 0.5 * k, y, r * 0.66 * k]], { base: far ? C.leafLow : C.leaf, back: far ? C.leaf : C.leafHi, belly: far ? C.leafDeep : C.leafLow, backAt: -0.2, bellyAt: 0.35 }, { fur: LEAF, u: x * 0.7 + r, seam: true }); };

// ---- los brazos y las piernas ----
function fingers(P, x, y, a, near, spread) {                                  // cinco raíces largas, cada una con su vuelta
  const C = P.col, k = P.k ?? 1, c = near ? C.bark : C.farBark, h = near ? C.barkHi : C.farBark, b = 0;                    // en limb, solo enteros: con medio tono no encuentra el color
  for (const [o, l, q] of [[-0.62, 10, 1], [-0.3, 13.4, -1], [0.02, 14.6, 1], [0.34, 12, -1], [0.8, 8, 1]]) { const f = a + o * spread, mx = x + Math.cos(f) * l * 0.5 * k, my = y + Math.sin(f) * l * 0.5 * k, g = f + q * 0.34; limb(x, y, mx, my, 2.9 * k, 2.1 * k, o < 0.1 ? h : c, b); limb(mx, my, mx + Math.cos(g) * l * 0.5 * k, my + Math.sin(g) * l * 0.5 * k, 2 * k, 0.8 * k, c, b); }
  voval(x, y, 3.6 * k, 3.3 * k, wood(C, near), { seam: near });
}
function barkArm(P, L, J, near, hx, hy, kx, ky, ex, ey, fx, fy) {
  const C = P.col, k = P.k ?? 1, a = L.hand ?? Math.atan2(fy - ey, fx - ex), W = wood(C, true);
  fingers(P, ex + Math.cos(a) * 2 * k, ey + Math.sin(a) * 2 * k, a, true, L.open || L.hand != null ? 1 : 0.62);
  flesh([[kx, ky, 4 * k], [lerp(kx, ex, 0.45), lerp(ky, ey, 0.45), 4.8 * k], [ex, ey, 3.6 * k]], W, { fur: BARK, u: 14, seam: true }); cracks(C, kx, ky, ex, ey, 4 * k, k, 3, 1);
  flesh([[hx, hy, 6.4 * k], [lerp(hx, kx, 0.5), lerp(hy, ky, 0.5), 5 * k], [kx, ky, 4.4 * k]], W, { fur: BARK, u: 5, seam: true }); cracks(C, hx, hy, kx, ky, 4.6 * k, k, 3, 2);
  voval(kx, ky, 2 * k, 1.8 * k, { base: C.crack }); voval(kx, ky, 1 * k, 0.9 * k, { base: C.barkLow });                                                     // el nudo de la madera
  { const X = lerp(kx, ex, 0.5), Y = lerp(ky, ey, 0.5), n = Math.atan2(ey - ky, ex - kx) - 1.9; limb(X, Y, X + Math.cos(n) * 8 * k, Y + Math.sin(n) * 8 * k, 1.8 * k, 1 * k, C.bark, 0); leafAt(C, X + Math.cos(n) * 8.4 * k, Y + Math.sin(n) * 8.4 * k, n + 0.6, k); leafAt(C, X + Math.cos(n) * 6 * k, Y + Math.sin(n) * 6 * k, n - 0.8, k); }   // un brote
  flesh([[hx - 3 * k, hy - 4.4 * k, 3.2 * k], [hx + 3.4 * k, hy - 4 * k, 2.8 * k]], { base: C.moss, back: C.mossHi, belly: C.leafLow }, { fur: MOSS, u: 2 });   // musgo en el hombro
}
const leafAt = (C, x, y, a, k, hi) => { limb(x, y, x + Math.cos(a) * 2.6 * k, y + Math.sin(a) * 2.6 * k, 2.4 * k, 1.8 * k, hi ? C.leafHi : C.leaf, 0); limb(x + Math.cos(a) * 2.6 * k, y + Math.sin(a) * 2.6 * k, x + Math.cos(a) * 4.8 * k, y + Math.sin(a) * 4.8 * k, 1.6 * k, 0.8 * k, C.leafHi, 0); };
// El otro brazo todavía es de elfo hasta la muñeca, flaco y largo; la mano ya no.
function elfArm(P, L, J, near, hx, hy, kx, ky, ex, ey, fx, fy) {
  const C = P.col, k = P.k ?? 1, a = L.hand ?? Math.atan2(fy - ey, fx - ex), c = { base: C.farSkin, belly: C.skinLow }; fingers(P, ex + Math.cos(a) * 2 * k, ey + Math.sin(a) * 2 * k, a, false, L.open || L.hand != null ? 1 : 0.62);
  flesh([[hx, hy, 5 * k], [lerp(hx, kx, 0.5), lerp(hy, ky, 0.5), 3.9 * k], [kx, ky, 3.2 * k]], c, { bias: -0.1, fur: SKIN }); flesh([[kx, ky, 3.2 * k], [lerp(kx, ex, 0.4), lerp(ky, ey, 0.4), 3.5 * k], [ex, ey, 2.8 * k]], c, { bias: -0.1, fur: SKIN });
  flesh([[lerp(kx, ex, 0.6), lerp(ky, ey, 0.6), 3.5 * k], [ex, ey, 3.3 * k]], wood(C, false), { bias: -0.4, fur: BARK }); limb(lerp(hx, kx, 0.35), lerp(hy, ky, 0.35), lerp(kx, ex, 0.5), lerp(ky, ey, 0.5), 1.4 * k, 0.8 * k, C.farBark, 0);
}
function leg(P, L, J, near, hx, hy, kx, ky, ex, ey, fx, fy) {
  const C = P.col, k = P.k ?? 1, b = near ? 0 : -0.5, W = wood(C, near), up = Math.min(1, (L.lift ?? 0) / 3), Y = fy - 1 * k, c = near ? C.bark : C.farBark;
  for (const [d, l, q] of [[-1, 9, 0.2], [-0.55, 6, 0.9], [1, 11, 0.1], [0.62, 7.4, 0.9]]) { const X = fx + d * 3 * k, E = fx + d * l * k, dy = up * 2.6 * k; limb(X, Y - 3 * k, (X + E) / 2, Y - (1.6 - q) * k + dy * 0.4, 3.4 * k, 2.4 * k, c, 0); limb((X + E) / 2, Y - (1.6 - q) * k + dy * 0.4, E, Y + (q + 0.3) * k + dy, 2.2 * k, 0.9 * k, c, 0); }   // el pie: raíces abiertas, que cuelgan cuando lo levanta
  flesh([[hx, hy, 6 * k], [lerp(hx, kx, 0.5), lerp(hy, ky, 0.5), 5 * k], [kx, ky, 4.2 * k]], W, { bias: b, fur: BARK, u: 9, seam: near });
  flesh([[kx, ky, 4.2 * k], [lerp(kx, ex, 0.5), lerp(ky, ey, 0.5), 4 * k], [fx, fy - 4 * k, 4.6 * k], [fx, fy - 2.4 * k, 5 * k]], W, { bias: b, fur: BARK, u: 20, seam: near });
  if (near) { cracks(C, hx, hy, kx, ky, 5 * k, k, 3, 3); cracks(C, kx, ky, fx, fy - 2 * k, 4 * k, k, 3, 4); flesh([[fx - 2.6 * k, fy - 4.6 * k, 1.8 * k], [fx + 0.6 * k, fy - 5.4 * k, 1.5 * k]], { base: C.moss, back: C.mossHi }, { fur: MOSS }); }
}

// ---- la copa, el tronco y los harapos ----
const BOUGHS = [[-2, -4, -15, -17, 6.6], [-1, -5, -9, -26, 7.4], [1, -5, 0.6, -21, 5.6], [-4, 0, -19, -8, 5.4]];   // de la espalda: dónde nace, dónde termina, cuánta hoja
function crown(B, P) {
  P.lit = Math.min(3, B.glow ?? 0); const k = P.k ?? 1, C = P.col, [x, y] = B.spine[3], tilt = (B.head[0] - x) * 0.03;
  for (const [a, b, u, v, r] of BOUGHS) { const mx = x + (a * 0.4 + u * 0.6 + 3) * k, my = y + (b * 0.5 + v * 0.45) * k, X = x + (u + tilt * -v) * k, Y = y + v * k; limb(x + a * k, y + b * k, mx, my, 4.6 * k, 3.4 * k, C.barkLow, 0); limb(mx, my, X, Y, 3.2 * k, 1.6 * k, C.bark, 0); tuftOf(C, X, Y, r, k, u < -12); }
}
function over(B, P) {
  const k = P.k ?? 1, C = P.col, [x, y] = B.spine[3], [u, v] = B.spine[1], [hx, hy] = B.spine[0], H = hurt()?.hole, free = (X, Y, r) => !(H && Math.hypot((X - H[0]) / (H[2] + r), (Y - H[1]) / (H[3] + r)) < 1.1), lit = P.lit ?? 0;
  cracks(C, x - 3 * k, y - 2 * k, u - 3 * k, v, 8 * k, k, 4, 1); cracks(C, u - 1 * k, v, hx - 1 * k, hy, 7 * k, k, 4, 3);
  { const X = lerp(u, x, 0.62) + 4 * k, Y = lerp(v, y, 0.62); if (free(X, Y, 5 * k)) {                                                                           // la piel que le queda, del pecho a la cintura
    flesh([[X + 0.4 * k, Y - 4.6 * k, 4.4 * k], [X + 0.6 * k, Y + 1 * k, 4.6 * k], [lerp(u, x, 0.1) + 3 * k, lerp(v, y, 0.05), 3.2 * k]], { base: C.skin, back: C.skinHi, belly: C.skinLow }, { fur: { n: 0.3, e: 1.5, s: 1.6 }, u: 2 });
    voval(X - 0.4 * k, Y + 0.2 * k, 3.1 * k, 3.9 * k, { base: C.crack }); voval(X - 0.2 * k, Y + 0.6 * k, (1.7 + lit * 0.24) * k, (2.4 + lit * 0.3) * k, { base: lit > 1 ? C.sapHot : C.sap }); limb(X + 0.2 * k, Y + 3.4 * k, X + 0.8 * k, Y + 8 * k, 1.3 * k, 0.7 * k, C.sapLow, 0);   // el hueco, con la savia
    if (lit) for (const [p, q] of [[5, -5], [-5, -4], [4.6, 6]]) limb(X, Y, X + p * k, Y + q * k, 0.9 * k, 0.6 * k, C.sap, 0); } }
  for (const [f, w, l] of [[0.5, -8.6, 5], [0.24, -8, 4.2]]) { const X = lerp(u, x, f) + w * k, Y = lerp(v, y, f); limb(X + 2 * k, Y, X - l * 0.6 * k, Y + 0.5 * k, 2.6 * k, 2 * k, C.shelf, 0); limb(X + 2 * k, Y - 1 * k, X - l * 0.6 * k, Y - 0.6 * k, 1 * k, 0.8 * k, C.shelfHi, 0); }   // hongos de repisa
  for (let i = 0; i < 9; i++) { const X = hx + (i - 4) * 1.75 * k, l = (6 + (i * 5) % 4) * k, Y = hy - 1.6 * k, s = (i - 4) * 0.12 + (B.trk ? Math.sin(B.ph * 6.283 + i) * 0.1 : 0); limb(X, Y, X + s * l, Y + l * 0.6, 2.8 * k, 3 * k, i % 2 ? C.rag : C.ragHi, 0); limb(X + s * l, Y + l * 0.6, X + s * l * 1.5, Y + l, 2.6 * k, 0.8 * k, i % 2 ? C.ragLow : C.rag, 0); }   // la pollera de hojas
  limb(hx - 7 * k, hy - 2.6 * k, hx + 7 * k, hy - 2.2 * k, 2.2 * k, 2.2 * k, C.vine, 0); limb(hx + 5 * k, hy - 3 * k, x - 5 * k, y + 1 * k, 1.6 * k, 1.4 * k, C.vine, 0);   // el cinto y una enredadera cruzada
  for (const f of [0.2, 0.5, 0.78]) leafAt(C, lerp(hx + 5 * k, x - 5 * k, f), lerp(hy - 3 * k, y + 1 * k, f), f > 0.4 ? -2.4 : -0.6, k * 0.8, true);
}

// ---- la cabeza ----
function head(B, P, x, y, a) {
  const C = P.col, k = P.k ?? 1, g = Math.max(0, B.gape), at = (u, v, h = 0.85) => { const [p, q] = rot(a * h, u * k, v * k); return [x + p, y + q]; }, W = wood(C, true), lit = P.lit ?? 0;
  const twig = (L, w, c) => { for (let i = 1; i < L.length; i++) limb(...at(...L[i - 1]), ...at(...L[i]), (w - (i - 1) * 0.8) * k, (w - i * 0.8) * k, c, 0); };
  twig([[0.6, -4], [3.4, -9], [2.6, -14]], 3, C.farBark); twig([[3.4, -9], [7.4, -12]], 1.8, C.farBark); leafAt(C, ...at(7.6, -12.4), a - 0.9, k);                 // la rama del otro lado
  flesh([[...at(-2.4, -1.4), 5 * k], [...at(-6.4, 2.6), 3.8 * k], [...at(-8, 8), 2.2 * k]], { base: C.leaf, back: C.leafHi, belly: C.leafLow }, { fur: LEAF, u: 4 });   // el pelo, hecho de hojas
  flesh([[...at(-1.6, -1.2), 5 * k], [...at(1.6, -0.8), 4.7 * k]], { base: C.skin, back: C.skinHi, belly: C.skinLow }, { fur: SKIN, seam: true, u: 3 });
  if (g > 0.1) { const [u, v] = at(3, 2.8 + g * 1.6); voval(u, v, 3 * k, (0.8 + g * 2.8) * k, { base: '#2c1210' }); if (lit > 0 || g > 0.6) { const [p, q] = at(2.2, 3.6 + g * 2); voval(p, q, 1.5 * k, 1 * k, { base: C.sapLow }); } }
  flesh([[...at(-1.2, 3 + g * 1.8), 2.7 * k], [...at(2.2, 4.6 + g * 3.4), 2.6 * k], [...at(3.6, 5.8 + g * 3.8), 1.4 * k]], W, { fur: BARK, seam: true });                // la quijada ya es de madera, con el mentón en punta
  limb(...at(3, -0.8), ...at(6.6, 1.3), 2.6 * k, 1.7 * k, C.skin, 0); limb(...at(5.4, 1.4), ...at(6.4, 1.6), 1 * k, 0.8 * k, C.skinLow, 0);                         // la nariz fina
  if (g > 0.15) for (const [u, l] of [[1.4, 1.6], [2.9, 2.2], [4.3, 1.6]]) { limb(...at(u, 2.2), ...at(u + 0.2, 2.2 + l), 1.1 * k, 0.6 * k, C.thorn, 0); limb(...at(u + 0.5, 4 + g * 3), ...at(u + 0.5, 2.8 + g * 3), 1 * k, 0.6 * k, C.thorn, 0); }   // espinas por dientes
  else limb(...at(1.8, 2.9), ...at(4.8, 2.7), 0.9 * k, 0.8 * k, C.crack, 0);
  flesh([[...at(-3.4, -4), 3.4 * k], [...at(0.6, -4.8), 3 * k], [...at(3.4, -3.6), 1.9 * k]], W, { fur: BARK, u: 7 });                                                // la frente de corteza, que baja por el costado de la cara
  flesh([[...at(-3.6, -2.6), 2.6 * k], [...at(-2.8, 1.2), 2 * k], [...at(-1.4, 3.4), 1.5 * k]], W, { fur: BARK, u: 12 }); limb(...at(-3.4, -3.4), ...at(-2.4, 1.6), 0.9 * k, 0.7 * k, C.crack, 0);
  { const [u, v] = at(2.3, -0.9); voval(u, v, 1.9 * k, 1.5 * k, { base: '#20180f' }); if (B.shut) limb(...at(0.9, -0.7), ...at(3.7, -0.6), 1.3 * k, 1.1 * k, C.skinLow, 0); else { const X = Math.round(u - 0.6), Y = Math.round(v - 0.5); R(X, Y, 2, 1, lit > 1 ? C.sapHot : C.iris); px(X + 1, Y, '#f4ffd0'); } }
  limb(...at(0.2, -2.8), ...at(4.6, -1.8), 1.7 * k, 1.2 * k, C.barkLow, 0);
  limb(...at(-2.6, 0), ...at(-8.6, -3.4), 3.2 * k, 2 * k, C.skin, 0); limb(...at(-8.6, -3.4), ...at(-12.4, -6), 1.9 * k, 0.8 * k, C.skinHi, 0); limb(...at(-3.4, 0.2), ...at(-7.8, -2.6), 1 * k, 0.8 * k, C.skinLow, 0);   // la oreja, larga como siempre
  twig([[-1.8, -5], [-3.6, -10.4], [-1.6, -16]], 3.4, C.bark); twig([[-3.6, -10.4], [-8, -13.6]], 2, C.bark); twig([[-2.6, -13], [1.8, -16.6]], 1.8, C.barkHi);           // los cuernos son ramas
  leafAt(C, ...at(-8.4, -14), a - 2.4, k, true); leafAt(C, ...at(-1.6, -16.4), a - 1.3, k); leafAt(C, ...at(2, -17), a - 0.4, k, true); leafAt(C, ...at(-3.2, -9), a - 2.9, k);
}
head.snout = [2.4, 1.8, 2.2, 3.6, 3];

// { legs, pal } vienen de beasts.js, que es quien lo pone en su lista. Duerme de pie, plantado, como los árboles.
const POSE = folkPoses([6, 24], { stand: { head: [5, -2.4] }, walk: { head: [5.6, -2], h: 0.97, f: 0.96 }, run: { head: [6.6, -1], h: 0.92, f: 0.88 }, alert: { head: [4.4, -3.6] }, guard: { head: [5.6, -1.6] }, roar: { head: [3, -4], snout: -0.7 } });
Object.assign(POSE, { sleep: { ...POSE.stand, h: 0.95, f: 0.9, dx: [-1, 4], fx: [0, 0], head: [5, 1.6], snout: 0.6, hand: [3, 26], fast: false }, lie: { ...POSE.stand, h: 0.92, f: 0.9 }, plant: { ...POSE.stoop, h: 0.72, f: 0.6, dx: [-5, 8], head: [6, -1], snout: 0.2 }, sun: { ...POSE.stand, h: 1.02, f: 1.05, dx: [-0.4, 0], head: [2.8, -4], snout: -0.6 } });
export const raigonDef = ({ legs, pal }) => ({
  W: 132, H: 98, hipX: -1.4, shX: 2, hipH: 20, shH: 38, r: [6.4, 6.6, 8, 8.8], bk: [0, 0.02, 0.04, 0.04], neck: [3.6, -1.6], neckR: 4.6, headR: 5, fur: BARK,
  legs: legs(-1.4, 2, { a: 10, b: 9, c: 3, w: 9, w2: 7, paw: 10, m: 12, dy: 1.2 }, { a: 14.6, b: 14.4, c: 2.8, w: 10, w2: 8, paw: 9, m: 14, dy: 0.4 }).map(L => ({ ...L, dx: L.near ? (L.front ? -3.4 : -2.6) : (L.front ? 5 : 4), draw: L.front ? (L.near ? barkArm : elfArm) : leg })),
  gaits: { walk: { duty: 0.72, offs: [0, 0.5, 0.5, 0], stride: 8, lift: 2.4, bob: 1.2 }, run: { duty: 0.6, offs: [0, 0.5, 0.5, 0], stride: 12, lift: 4, bob: 1.8 } },
  tail: { root: [-2, 0], n: 1, len: 0.4, w: [1, 1], rest: [2.2, 2.2], k: 12, grav: 10, col: (i, n, c) => c.back },
  pose: POSE, head, under: crown, over, neckCol: { bellyAt: 0.8 },
  pal: skin => { const s = mix(skin, '#a8b478', 0.24), b = mix('#6f5038', skin, 0.08); return pal(b, { back: shade(b, 1.18), belly: shade(b, 0.82), bellyAt: 0.5, limb: b, limb2: b, far: shade(b, 0.62), paw: b, farPaw: shade(b, 0.6),
    skin: s, skinHi: mix(s, '#fff0d0', 0.25), skinLow: shade(s, 0.76), farSkin: shade(s, 0.86), bark: b, barkHi: shade(b, 1.28), barkLow: shade(b, 0.72), farBark: shade(b, 0.74), crack: '#2e2018', moss: '#6d8a3a', mossHi: '#94ae50', leaf: '#4a8240', leafHi: '#7fb04a', leafLow: '#2f6038', leafDeep: '#234a30',
    rag: '#5f7a34', ragHi: '#86963e', ragLow: '#4a5c2c', vine: '#3f6632', shelf: '#c08a4c', shelfHi: '#ecd2a0', sap: '#f08ad0', sapHot: '#ffc0ea', sapLow: '#a84a88', thorn: '#e0d4a4', iris: '#b6f05a', rim: shade(b, 0.28) }); },
});
