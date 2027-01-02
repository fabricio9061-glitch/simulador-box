// El cuerpo del Encono: el orco que mutó (world/mutagen.js). Un orco ya era grande; este mide más del doble y tiene la estampa de un toro parado en dos patas: el lomo levantado y
// peludo arriba de los hombros, el cuello que no se ve, y unos cuernos de hueso que le nacen pegados en la frente y se abren. Los colmillos de abajo, que en los orcos asoman, le
// llegan a los ojos. Lo que queda del orco: el verde del cuero, la pintura de guerra, el taparrabo de cuero con sus trofeos y el rodete. Del Mutágeno: los bultos rosados y las
// chorreaduras de la sien, como las del elefante en celo. Cuando se enfurece (B.glow, de 0 a 3) el cuero se le pone rojo y las venas se le encienden. Medidas en puntos; un orco mide 23.
import { R, px } from './rig-kit.js?v=922';
import { flesh, limb, voval } from './flesh.js?v=922';
import { mix, shade, rot } from './body.js?v=922';
import { hurt } from './hurt-now.js?v=922';
import { folkPoses, lerp } from './folk-acts.js?v=922';

const HIDE = { n: 0.25, e: 0.35, s: 3 }, SHAG = { n: 0.6, e: 2.2, s: 1.7 }, LEATHER = { n: 0.3, e: 1, s: 2 };

// ---- los brazos y las piernas ----
function fist(P, x, y, a, near, open) {
  const C = P.col, k = P.k ?? 1, c = near ? C.hand : C.farHand, r = 5 * k, b = near ? 0 : -0.5, ca = Math.cos(a), sa = Math.sin(a), at = (u, v) => [x + (ca * u - sa * v) * k, y + (sa * u + ca * v) * k];
  if (open) { for (const [v, l] of [[-3.2, 7], [-0.6, 8.2], [2, 7.4]]) { limb(...at(2, v), ...at(l, v * 1.25), 2.9 * k, 2.2 * k, c, b); limb(...at(l, v * 1.25), ...at(l + 2.2, v * 1.3 + 0.8), 1.7 * k, 0.8 * k, near ? C.claw : C.farClaw, 0); } limb(...at(0, 3.6), ...at(3.6, 6), 2.8 * k, 2 * k, c, b); voval(x, y, r, r * 0.95, c, { seam: near }); return; }
  voval(...at(0.6, 0), r * 1.1, r, c, { seam: near }); if (near) { for (const v of [-2.8, -0.4, 2]) { voval(...at(4, v), 1.9 * k, 1.5 * k, { base: C.knuckle }); } limb(...at(-1, 2.6), ...at(3.4, 3.8), 2.4 * k, 1.9 * k, c, 0); }   // el puño, con el pulgar cruzado
}
const veins = (P, x, y, n, k, lit) => { const C = P.col, c = lit ? C.fire : C.vein, X = (u, v) => [x + Math.cos(n) * u * k - Math.sin(n) * v * k, y + Math.sin(n) * u * k + Math.cos(n) * v * k]; limb(...X(-5, 1), ...X(0, -0.8), 1.1 * k, 0.9 * k, c, 0); limb(...X(0, -0.8), ...X(4.6, 0.8), 0.9 * k, 0.7 * k, c, 0); limb(...X(0, -0.8), ...X(3.4, -2.6), 0.9 * k, 0.6 * k, c, 0); };
const red = (P, c) => { const g = P.rage ?? 0; return g ? mix(c, '#b8402e', g * 0.13) : c; };
function arm(P, L, J, near, hx, hy, kx, ky, ex, ey, fx, fy) {
  const C = P.col, k = P.k ?? 1, a = L.hand ?? Math.atan2(fy - ey, fx - ex), skin = red(P, near ? C.limb : C.far), c = { base: skin, back: near ? red(P, C.back) : skin, belly: shade(skin, 0.88), backAt: -0.5 }, b = near ? 0 : -0.5, n = Math.atan2(ey - ky, ex - kx);
  flesh([[hx, hy, 6.8 * k], [lerp(hx, kx, 0.5), lerp(hy, ky, 0.5), 6.2 * k], [kx, ky, 4.4 * k]], c, { bias: b, fur: HIDE, u: 5, seam: near });
  flesh([[kx, ky, 4.4 * k], [lerp(kx, ex, 0.4), lerp(ky, ey, 0.4), 5.6 * k], [ex, ey, 3.9 * k]], c, { bias: b, fur: HIDE, u: 14, seam: near });
  { const p = lerp(kx, ex, 0.68), q = lerp(ky, ey, 0.68), s = Math.sin(n), d = Math.cos(n), w = 5.4 * k; for (const o of [-1.6, 1.2]) limb(p + d * o * k + s * w, q + s * o * k - d * w, p + d * o * k - s * w, q + s * o * k + d * w, 2.4 * k, 2.4 * k, near ? C.hide : C.farHide, 0); if (near) for (const v of [-3, 0, 3]) voval(p - s * v * k, q + d * v * k, 1 * k, 0.9 * k, { base: C.bone }); }   // la muñequera de cuero, con tachas de hueso
  if (near && P.rage) veins(P, lerp(kx, ex, 0.24), lerp(ky, ey, 0.24), n, k * 0.8, P.rage > 1);
  fist(P, ex + Math.cos(a) * 3.2 * k, ey + Math.sin(a) * 3.2 * k, a, near, !!L.open || L.hand != null && L.hand < -0.3);
  if (near) { flesh([[hx - 1 * k, hy - 1.4 * k, 7 * k], [hx + 0.4 * k, hy + 2 * k, 6.6 * k]], { base: skin, back: red(P, C.back), belly: skin }, { fur: HIDE, u: 3 }); for (const [u, v] of [[-3, 2.6], [0, 3.4], [3, 2.6]]) limb(hx + u * k, hy + (v - 3.4) * k, hx + (u + 0.5) * k, hy + (v + 0.8) * k, 1.7 * k, 1.2 * k, C.paint, 0); }   // el hombro, con tres rayas de pintura
}
function leg(P, L, J, near, hx, hy, kx, ky, ex, ey, fx, fy) {
  const C = P.col, k = P.k ?? 1, b = near ? 0 : -0.5, skin = red(P, near ? C.limb : C.far), X = fx, Y = fy - 1.8 * k;
  flesh([[X - 3.4 * k, Y, 2.1 * k], [X + 1.4 * k, Y - 0.5 * k, 2.6 * k], [X + 5.6 * k, Y + 0.2 * k, 1.8 * k]], { base: near ? C.hand : C.farHand }, { bias: b, fur: HIDE });
  for (const v of [4.4, 6.2]) limb(X + v * k, fy - 2 * k, X + (v + 1.7) * k, fy - 0.8 * k, 1.5 * k, 0.8 * k, near ? C.claw : C.farClaw, 0);
  flesh([[hx, hy, 6 * k], [lerp(hx, kx, 0.55), lerp(hy, ky, 0.55), 5.4 * k], [kx, ky, 4 * k]], { base: skin, back: skin, belly: shade(skin, 0.88) }, { bias: b, fur: HIDE, u: 9, seam: near });
  flesh([[kx, ky, 4 * k], [lerp(kx, ex, 0.5), lerp(ky, ey, 0.5), 4.2 * k], [fx - 0.8 * k, fy - 3.6 * k - L.lift * 0.1, 3 * k]], { base: skin, back: skin, belly: shade(skin, 0.88) }, { bias: b, fur: HIDE, u: 20, seam: near });
  flesh([[lerp(kx, fx, 0.45) - 0.4 * k, lerp(ky, fy, 0.45), 3.9 * k], [lerp(kx, fx, 0.75) - 0.6 * k, lerp(ky, fy, 0.75), 3.4 * k]], { base: near ? C.shag : C.farShag }, { bias: b, fur: SHAG, u: 30 });   // las canilleras de pelo
}

// ---- el lomo, la melena y los trapos ----
function hump(B, P) {
  P.rage = Math.min(3, B.glow ?? 0); const k = P.k ?? 1, c = P.col, [x, y] = B.spine[3], [u, v] = B.spine[1], up = Math.min(1, P.rage / 2), hide = red(P, c.base);
  flesh([[lerp(u, x, 0.2) - 3 * k, lerp(v, y, 0.2), 6.6 * k], [lerp(u, x, 0.75) - 4.6 * k, lerp(v, y, 0.8) - 3 * k, 9.6 * k], [x - 0.6 * k, y - 5 * k, 7.6 * k]], { base: hide, back: red(P, c.back), belly: hide, backAt: -0.3 }, { fur: HIDE, u: 3 });
  for (let i = 0; i < 9; i++) { const f = 1.25 - i * 0.15, h = [6, 8.6, 10.6, 12, 12.4, 12, 11, 9.6, 8][i], X = lerp(u, x, f) - (h * (i < 2 ? 0.2 : 0.55) + i * 0.6) * k, Y = lerp(v, y, f) - (h * (i < 5 ? 0.94 - i * 0.1 : 0.46)) * k, l = (5.4 + (i % 3) + up * 2.4) * k, a = -2.1 - i * 0.16 + (1 - up) * -0.35; limb(X + 1.6 * k, Y + 2.6 * k, X + Math.cos(a) * l, Y + Math.sin(a) * l, 5.2 * k, 1.4 * k, i % 2 ? c.mane : c.maneHi, 0); }   // la crin, que se le para cuando se enfurece
}
const LUMPS = [[0.9, -8, -1, 1.9], [0.5, -9.4, 0.6, 1.5], [0.15, -6, -1, 1.7]];
function over(B, P) {
  const k = P.k ?? 1, c = P.col, [x, y] = B.spine[3], [u, v] = B.spine[1], [hx, hy] = B.spine[0], H = hurt()?.hole, free = (X, Y, r) => !(H && Math.hypot((X - H[0]) / (H[2] + r), (Y - H[1]) / (H[3] + r)) < 1.1);
  { const X = lerp(u, x, 0.72) + 3.8 * k, Y = lerp(v, y, 0.72); if (free(X, Y, 5 * k)) { voval(X, Y, 5.2 * k, 4.4 * k, { base: red(P, c.chest) }, { seam: true }); limb(X - 3.4 * k, Y - 3 * k, X + 2.6 * k, Y + 1.4 * k, 1.6 * k, 1.3 * k, c.paint, 0); limb(X + 3 * k, Y - 3.2 * k, X - 2.6 * k, Y + 1.8 * k, 1.6 * k, 1.3 * k, c.paint, 0); } }   // el pecho, con la cruz del que ganó en el círculo
  for (const [f, w] of [[0.38, 5], [0.12, 4.6], [-0.12, 4]]) { const X = lerp(u, x, f) + w * k, Y = lerp(v, y, f); limb(X - 3.4 * k, Y + 0.4 * k, X + 1.4 * k, Y, 1 * k, 0.7 * k, c.crease, 0); }
  for (const [f, dx, dy, s] of LUMPS) { const X = lerp(u, x, f) + dx * k, Y = lerp(v, y, f) + dy * k; if (free(X, Y, s * k)) { voval(X, Y, s * 1.3 * k, s * k, { base: c.spot }); voval(X - 0.2 * k, Y - 0.3 * k, s * 0.7 * k, s * 0.5 * k, { base: c.glow }); } }
  if (P.rage) { veins(P, lerp(u, x, 0.5) - 1 * k, lerp(v, y, 0.5) - 1 * k, -0.9, k * 0.95, P.rage > 1); if (P.rage > 1) veins(P, lerp(u, x, 0.1) + 1 * k, lerp(v, y, 0.1), -0.4, k * 0.85, P.rage > 2); }
  flesh([[hx - 6.2 * k, hy - 2.6 * k, 2.1 * k], [hx + 0.6 * k, hy - 1.2 * k, 2.4 * k], [hx + 6.6 * k, hy - 2.8 * k, 2.1 * k]], { base: c.hide }, { fur: LEATHER });                                              // el cinto
  for (const [X, l, w] of [[-4.2, 8, 4], [0, 9.6, 5], [4.6, 8.4, 4.4]]) flesh([[hx + X * k, hy, w * 0.55 * k], [hx + X * 1.1 * k, hy + l * 0.55 * k, w * 0.6 * k], [hx + X * 1.2 * k, hy + l * k, w * 0.3 * k]], { base: X ? c.hide : c.hideHi }, { fur: LEATHER, u: X + 9 });   // el taparrabo
  { const X = hx + 3.6 * k, Y = hy + 0.4 * k; voval(X, Y, 2.5 * k, 2.2 * k, { base: c.bone }, { seam: true }); limb(X - 0.9 * k, Y + 1.8 * k, X + 0.9 * k, Y + 1.8 * k, 1.8 * k, 1.8 * k, c.bone, 0); px(Math.round(X - 1), Math.round(Y), '#3a2a22'); px(Math.round(X + 1), Math.round(Y), '#3a2a22'); }   // el trofeo
}

// ---- la cabeza ----
function horn(at, k, c, far) {                                               // nace gordo en la frente, baja un poco, y sube con la punta para adelante
  const S = far ? [[1.4, -5.2], [4.4, -7.4], [8.6, -9.6], [9.6, -14]] : [[-1.6, -4.6], [-5, -5.8], [-4.6, -11], [0.6, -14.8]], w = far ? [3, 2.6, 1.9, 0.7] : [3.6, 3.4, 2.5, 0.8], dark = far ? c.farHorn : c.horn;
  const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8, m = 1 - t, q = [m * m * m, 3 * m * m * t, 3 * m * t * t, t * t * t]; pts.push([...at(q[0] * S[0][0] + q[1] * S[1][0] * 1.3 + q[2] * S[2][0] * 1.2 + q[3] * S[3][0], q[0] * S[0][1] + q[1] * S[1][1] + q[2] * S[2][1] + q[3] * S[3][1]), (q[0] * w[0] + q[1] * w[1] + q[2] * w[2] + q[3] * w[3]) * k]); }
  flesh(pts, { base: dark, back: shade(dark, 1.12), belly: shade(dark, 0.78) }, { fur: { n: 0.5, e: 0, s: 1.4 }, seam: true });
}
function head(B, P, x, y, a) {
  const c = P.col, k = P.k ?? 1, g = Math.max(0, B.gape), at = (u, v, h = 0.85) => { const [p, q] = rot(a * h, u * k, v * k); return [x + p, y + q]; }, base = red(P, c.base), skin = { base, back: red(P, c.back), belly: base, backAt: -0.55 }, lit = (P.rage ?? 0) > 1;
  horn(at, k, c, true);
  limb(...at(-4.4, -2.6), ...at(-9.6, -3.6), 4.6 * k, 3 * k, c.mane, 0); limb(...at(-4.6, -1), ...at(-9, 2.6), 4 * k, 1.8 * k, c.maneHi, 0);              // el pelo, tirado para atrás
  flesh([[...at(-2.6, -1), 5.2 * k], [...at(1.2, -1.6), 4.8 * k]], skin, { fur: HIDE, seam: true, u: 3 });
  if (g > 0.1) { const [u, v] = at(3, 2.6 + g * 1.4); voval(u, v, 3.4 * k, (0.8 + g * 2.4) * k, { base: '#43161c' }); if (g > 0.45) { const [p, q] = at(2.4, 4 + g * 2); voval(p, q, 1.9 * k, 0.9 * k, { base: '#b0525a' }); } }
  flesh([[...at(-1.4, 3 + g * 1.6), 3 * k], [...at(2.4, 4.4 + g * 3), 3.5 * k], [...at(5, 4 + g * 3), 2.7 * k]], { base: red(P, c.jaw), back: red(P, c.jaw), belly: shade(red(P, c.jaw), 0.84) }, { fur: HIDE, seam: true });   // la quijada
  flesh([[...at(1.6, 0.6), 3 * k], [...at(5, 1), 2.5 * k]], { base: red(P, c.muzzle) }, { fur: HIDE });                                                         // el hocico, ancho y chato
  { const [u, v] = at(6.6, 0.2); voval(u, v, 1.9 * k, 1.5 * k, { base: c.nose }); px(Math.round(u), Math.round(v), '#2a1818'); const [p, q] = at(6, 2); limb(p - 0.8 * k, q, p + 1 * k, q + 0.2 * k, 1 * k, 1 * k, c.ring, 0); }
  if (g > 0.15) for (const [u, l] of [[2.2, 1.2], [4, 1.4]]) limb(...at(u, 2.2), ...at(u, 2.2 + l), 1.2 * k, 0.8 * k, c.tooth, 0);
  { const d = g * 2.8; limb(...at(1.4, 3.4 + d), ...at(1, 0.8 + d), 1.6 * k, 0.9 * k, c.toothLow, 0); limb(...at(4.4, 3.8 + d), ...at(5.6, 0.6 + d), 2.6 * k, 2 * k, c.tooth, 0); limb(...at(5.6, 0.6 + d), ...at(4.9, -2.6 + d), 2 * k, 0.8 * k, c.tooth, 0); }   // el colmillo de abajo, que le llega al ojo
  { const [u, v] = at(-1.4, -0.4); limb(u, v, ...at(-1.8, 3.6), 1.5 * k, 0.9 * k, c.musth, 0); voval(u, v, 1.3 * k, 1.1 * k, { base: c.spot }); }                 // la sien, que chorrea
  { const [u, v] = at(2.2, -1.5); voval(u, v, 2 * k, 1.4 * k, { base: '#241416' }); if (B.shut) limb(...at(0.8, -1.3), ...at(3.6, -1.2), 1.4 * k, 1.2 * k, base, 0); else { const X = Math.round(u - 0.6), Y = Math.round(v - 0.5); R(X, Y, 2, 1, lit ? '#ff6a3a' : c.iris); px(X + 1, Y, lit ? '#ffe0a0' : '#fff0c8'); } }
  limb(...at(-0.8, -3.6), ...at(4.8, -2.2), 3 * k, 2.2 * k, red(P, c.brow), 0.1);
  limb(...at(-1.6, -4.6), ...at(2.6, -4.4), 4.4 * k, 3.6 * k, c.horn, 0); limb(...at(0.4, -5.6), ...at(0.6, -3.4), 0.8 * k, 0.8 * k, shade(c.horn, 0.7), 0);          // donde se juntan los cuernos: un casco de hueso
  horn(at, k, c, false);
}
head.snout = [2.6, 2, 2.6, 4, 3.2];

// { legs, pal } vienen de beasts.js, que es quien lo pone en su lista.
const POSE = folkPoses([5, 22], { stand: { head: [7, 0.8] }, walk: { head: [7.6, 1.2] }, run: { head: [8, 1.6], f: 0.78 }, alert: { head: [6.4, -1] }, guard: { head: [7.6, 1.4], f: 0.84 }, smash: { head: [7, 0.4] }, roar: { head: [5.4, -2] }, sleep: { head: [6.4, 2] } });
Object.assign(POSE, { paw: { ...POSE.guard, h: 0.82, f: 0.62 }, charge: { ...POSE.run, h: 0.8, f: 0.6, head: [8, 2.4], snout: 0.72 }, lurk: { ...POSE.guard, h: 0.56, f: 0.44 } });
export const enconoDef = ({ legs, pal }) => ({
  W: 124, H: 84, hipX: -1.6, shX: 2.4, hipH: 18, shH: 34, r: [7, 7.8, 10, 10.4], bk: [0, 0.02, 0.05, 0.05], neck: [4, 0.6], neckR: 6, headR: 5.4, fur: HIDE,
  legs: legs(-1.6, 2.4, { a: 9, b: 7.8, c: 2.8, w: 9, w2: 7, paw: 10, m: 12, dy: 1.2 }, { a: 13.6, b: 13.4, c: 2.8, w: 11, w2: 9, paw: 10, m: 14, dy: 0.4 }).map(L => ({ ...L, dx: L.near ? (L.front ? -4 : -2) : (L.front ? 5.4 : 3.4), draw: L.front ? arm : leg })),
  gaits: { walk: { duty: 0.66, offs: [0, 0.5, 0.5, 0], stride: 10, lift: 2.2, bob: 1.8 }, run: { duty: 0.46, offs: [0, 0.5, 0.5, 0], stride: 17, lift: 5, bob: 2.8 } },
  tail: { root: [-2, 0], n: 1, len: 0.4, w: [1, 1], rest: [2.2, 2.2], k: 12, grav: 10, col: (i, n, c) => c.back },
  pose: POSE, head, under: hump, over, neckCol: { bellyAt: 0.8 },
  pal: skin => { const c = mix(skin, '#5c7a3e', 0.34); return pal(c, { back: mix(c, '#3a4a30', 0.42), belly: mix(c, '#d8cc98', 0.2), bellyAt: 0.45, limb: c, limb2: c, far: shade(c, 0.64), paw: c, farPaw: shade(c, 0.6), hand: mix(c, '#5a5a34', 0.2), farHand: shade(mix(c, '#5a5a34', 0.2), 0.64), knuckle: mix(c, '#d0b080', 0.3), claw: '#d2c49c', farClaw: '#8c8268', chest: mix(c, '#d8cc98', 0.22),
    crease: shade(c, 0.66), jaw: mix(c, '#c8b880', 0.14), muzzle: mix(c, '#8a7a50', 0.24), nose: mix(c, '#6a4a3a', 0.5), brow: mix(c, '#38402a', 0.4), vein: mix(c, '#a0384a', 0.6), fire: '#ff7a3c', spot: '#a84a88', glow: '#f08ad0', musth: mix(c, '#3a2030', 0.62),
    mane: '#33241e', maneHi: '#4c362a', shag: '#5c4434', farShag: '#3e2e26', hide: '#7a5234', hideHi: '#94683f', farHide: '#4e3626', horn: '#b8a582', farHorn: '#84765e', bone: '#e6dcbc', ring: '#d8a43c', paint: '#c2452f', tooth: '#efe4bc', toothLow: '#c8bb92', iris: '#f0b23a', rim: shade(c, 0.28) }); },
});
