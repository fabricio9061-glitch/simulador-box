// El cuerpo del Engendro: la persona que mutó (world/mutagen.js). Mide más del doble que una persona, y nada le quedó parejo: un brazo enorme que casi arrastra por el piso, con el puño
// del tamaño de una roca, y el otro flaco y encogido; la joroba más alta que la cabeza; las piernas cortas y torcidas. Los huesos siguieron creciendo por su cuenta, como en el
// gigantismo de verdad: el arco de las cejas salido, la mandíbula que le sobra, las manos y los pies de más. Lo que queda de la persona: el color de la piel, unos mechones de pelo
// y la ropa hecha tiras. Del Mutágeno: los bultos violetas, las venas y el ojo encendido. Medidas en puntos del dibujo; una persona mide 21.
import { R, px } from './rig-kit.js?v=836';
import { flesh, limb, voval } from './flesh.js?v=836';
import { mix, shade, rot } from './body.js?v=836';
import { hurt } from './hurt-now.js?v=836';

const SKIN = { n: 0.2, e: 0.35, s: 3.4 }, TORN = { n: 0.3, e: 1.3, s: 2 }, TAIL = [2.2, 2.2];
const lerp = (a, b, k) => a + (b - a) * k;

// ---- los brazos y las piernas ----
function fist(P, x, y, a, near, open) {                                     // la palma y los dedos, gordos como troncos
  const C = P.col, k = P.k ?? 1, c = near ? C.hand : C.farHand, s = near ? 1 : 0.46, r = 5.1 * s * k;
  const dig = (v, l) => { const b = a + v * (open ? 0.42 : 0.2), bx = x + Math.cos(b) * r * 0.62 - Math.sin(a) * v * r * 0.5, by = y + Math.sin(b) * r * 0.62 + Math.cos(a) * v * r * 0.5; limb(bx, by, bx + Math.cos(b) * l * s * k, by + Math.sin(b) * l * s * k, 3 * s * k, 2.3 * s * k, c, near ? 0 : -0.5); if (near) { const e = Math.cos(b), f = Math.sin(b); limb(bx + e * l * s * k, by + f * l * s * k, bx + e * (l + 0.8) * s * k, by + f * (l + 0.8) * s * k, 1.4 * k, 1 * k, C.nail, 0); } };
  dig(-1, open ? 4.2 : 2.6); dig(1, open ? 4 : 2.4);
  voval(x, y, r, r * 0.92, c, { seam: near }); dig(0, open ? 4.6 : 3);
  if (near) for (const [u, v] of [[-0.25, -0.62], [0.15, -0.66]]) voval(x + u * r * 1.4, y + v * r, 1.2 * k, 0.9 * k, { base: C.knuckle });
}
function arm(P, L, J, near, hx, hy, kx, ky, ex, ey, fx, fy) {
  const C = P.col, k = P.k ?? 1, a = L.hand ?? Math.atan2(fy - ey, fx - ex), hang = fy > ey;
  if (!near) {                                                             // el flaco: hueso y pellejo
    flesh([[hx, hy, 2.5 * k], [kx, ky, 1.8 * k]], { base: C.far, back: C.far, belly: shade(C.far, 0.9) }, { bias: -0.45, fur: SKIN, u: 5 });
    flesh([[kx, ky, 1.9 * k], [ex, ey, 1.4 * k]], { base: C.far }, { bias: -0.45, fur: SKIN, u: 14 });
    fist(P, ex + Math.cos(a) * 1.4 * k, ey + Math.sin(a) * 1.4 * k, a, false, true); return;
  }
  const c = { base: C.limb, back: C.back, belly: shade(C.limb, 0.9), backAt: -0.55 };
  flesh([[hx, hy, 6.6 * k], [lerp(hx, kx, 0.45), lerp(hy, ky, 0.45), 6 * k], [kx, ky, 4.4 * k]], c, { fur: SKIN, u: 5, seam: true });
  flesh([[kx, ky, 4.5 * k], [lerp(kx, ex, 0.45), lerp(ky, ey, 0.45), 5.9 * k], [ex, ey, 4.1 * k]], c, { fur: SKIN, u: 14, seam: true });
  { const mx = lerp(kx, ex, 0.4), my = lerp(ky, ey, 0.4), n = Math.atan2(ey - ky, ex - kx) - Math.PI / 2, X = (u, v) => [mx + Math.cos(n + Math.PI / 2) * u * k + Math.cos(n) * v * k, my + Math.sin(n + Math.PI / 2) * u * k + Math.sin(n) * v * k];   // las venas del antebrazo
    limb(...X(-5, 1.6), ...X(0.6, 0.2), 1.1 * k, 0.9 * k, C.vein, 0); limb(...X(0.6, 0.2), ...X(4.6, 1.8), 0.9 * k, 0.6 * k, C.vein, 0); limb(...X(0.6, 0.2), ...X(3.6, -2), 0.9 * k, 0.6 * k, C.vein, 0); }
  { const [u, v] = [lerp(hx, kx, 0.4), lerp(hy, ky, 0.4)]; voval(u - 3 * k, v, 2 * k, 1.7 * k, { base: C.spot }); voval(u - 3.1 * k, v - 0.3 * k, 1 * k, 0.8 * k, { base: C.glow }); }
  fist(P, ex + Math.cos(a) * 3.4 * k, ey + Math.sin(a) * 3.4 * k, a, true, !hang && !P.grip);
}
function leg(P, L, J, near, hx, hy, kx, ky, ex, ey, fx, fy) {
  const C = P.col, k = P.k ?? 1, b = near ? 0 : -0.5, up = L.air || L.lift > 0.2, skin = near ? C.limb : C.far, rag = near ? C.rag : C.farRag, X = fx, Y = fy - 1.7 * k;
  flesh([[X - 3 * k, Y, 1.9 * k], [X + 1.4 * k, Y - 0.3 * k, 2.2 * k], [X + 5.4 * k, Y + 0.3 * k, 1.5 * k]], { base: near ? C.hand : C.farHand }, { bias: b, fur: SKIN });   // el pie, descalzo
  if (near) for (const v of [3.6, 5.2, 6.4]) px(Math.round(X + v * k), Math.round(fy - 1.4 * k), C.nail);
  flesh([[kx, ky, 3.9 * k], [lerp(kx, ex, 0.5), lerp(ky, ey, 0.5), 3.8 * k], [fx - 0.8 * k, fy - 3.4 * k - L.lift * 0.1, 2.9 * k]], { base: skin, back: skin, belly: shade(skin, 0.9) }, { bias: b, fur: SKIN, u: 20, seam: near });
  flesh([[hx, hy, 4.9 * k], [lerp(hx, kx, 0.6), lerp(hy, ky, 0.6), 4.3 * k], [kx + 0.2 * k, ky + 0.2 * k, 4 * k]], { base: rag, back: rag, belly: shade(rag, 0.88) }, { bias: b, fur: TORN, u: 9 });   // lo que queda del pantalón
}

// ---- la joroba, los trapos y los bultos ----
function hump(B, P) {                                                        // va detrás del cuerpo
  const k = P.k ?? 1, c = P.col, [x, y] = B.spine[3], [u, v] = B.spine[2];
  flesh([[lerp(u, x, 0.1) - 3.4 * k, lerp(v, y, 0.1) + 0.6 * k, 6 * k], [lerp(u, x, 0.8) - 3.6 * k, lerp(v, y, 0.85) - 4 * k, 8.8 * k]], { base: c.base, back: c.back, belly: c.base, backAt: -0.35 }, { fur: SKIN, u: 3 });
  for (const [f, d, l] of [[0.15, 5.4, 1.9], [0.55, 7.6, 2.4], [0.95, 9, 2.5], [1.3, 8.2, 1.9]]) { const X = lerp(u, x, f) - (3.6 + d * (f > 1 ? 0.25 : 0.72)) * k, Y = lerp(v, y, f) - (2.4 + d * (f > 1 ? 1.02 : 0.62)) * k; voval(X, Y, l * k, l * 0.8 * k, { base: c.bone, back: c.bone, belly: c.boneLow }); }   // las vértebras, que le levantan la piel
}
const LUMPS = [[0.75, -9.6, -7.2, 1.9], [0.2, -5.6, -0.6, 1.5], [0.95, -4.4, -8.6, 1.3], [-0.5, 1.6, 0.4, 1.3]];
function over(B, P) {
  const k = P.k ?? 1, c = P.col, [x, y] = B.spine[3], [u, v] = B.spine[2], [p, q] = B.spine[1], [hx, hy] = B.spine[0], H = hurt()?.hole;
  flesh([[hx, hy - 0.2 * k, 5.6 * k], [lerp(hx, p, 0.55), lerp(hy, q, 0.55), 5.7 * k]], { base: c.rag, back: c.rag, belly: shade(c.rag, 0.86) }, { fur: TORN, u: 4 });   // la cintura del pantalón
  for (const [f, w, s] of [[0.1, -4.4, 0], [0.42, -4.2, 0.5], [0.8, -3.6, 1]]) limb(lerp(p, x, f) + (3 + w) * k, lerp(q, y, f) + 1.5 * k, lerp(p, x, f + 0.24) + (3.2 + w) * k, lerp(q, y, f + 0.24) + 1.5 * k, (4 - s) * k, (3.4 - s * 0.4) * k, c.shirt, 0);   // una tira de la camisa, cruzada
  for (const [a, b] of [[0.2, 3.6], [0.5, 4.6], [0.78, 4.4]]) { const X = lerp(p, x, a) + b * k, Y = lerp(q, y, a); limb(X, Y, X - 2.8 * k, Y + 1.5 * k, 0.9 * k, 0.6 * k, c.vein, 0); }
  for (const [f, dx, dy, s] of LUMPS) { const X = lerp(u, x, f) + dx * k, Y = lerp(v, y, f) + dy * k; if (H && Math.hypot((X - H[0]) / (H[2] + s * k), (Y - H[1]) / (H[3] + s * k)) < 1.1) continue; voval(X, Y, s * 1.25 * k, s * k, { base: c.spot }); voval(X - 0.1 * k, Y - 0.25 * k, s * 0.66 * k, s * 0.5 * k, { base: c.glow }); }
  if (B.held?.rock) { const L = B.legs[3]; boulder(L.fx, L.fy - 1 * k, 5 * k); }
}
function boulder(x, y, r) { voval(x, y, r * 1.15, r, { base: '#8d8a86', back: '#b0aca6', belly: '#5f5d60' }, { seam: true }); voval(x - r * 0.4, y - r * 0.3, r * 0.4, r * 0.25, { base: '#a5a19b' }); limb(x + r * 0.1, y + r * 0.1, x + r * 0.7, y - r * 0.4, 1, 1, '#6d6a6c', 0); }
export function trunk(x, y, a, k, col) {                                    // el árbol que arrancó, agarrado de la punta: las raíces pegan
  const c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + (c * u - s * v) * k, y + (s * u + c * v) * k], bark = { base: '#7a5638', back: '#94704a', belly: '#553a26' };
  for (const [v, l, w] of [[-3.4, 6.5, -2.4], [-1, 8, -0.6], [1.6, 7.4, 1.6], [3.4, 5.4, 3]]) limb(...at(20, v * 0.7), ...at(20 + l, v + w), 2 * k, 0.9 * k, '#5f432c', 0);
  flesh([[...at(-5, 0), 1.9 * k], [...at(8, 0), 2.6 * k], [...at(20, 0), 3.9 * k]], bark, { fur: { n: 0.5, e: 0.4, s: 1.6 }, seam: true });
  limb(...at(8, -2), ...at(11, -5.4), 1.7 * k, 0.9 * k, '#7a5638', 0); voval(...at(12, -6), 1.9 * k, 1.5 * k, { base: '#5f9e45' });
}

// ---- la cabeza ----
function head(B, P, x, y, a) {
  const c = P.col, k = P.k ?? 1, g = Math.max(0, B.gape), at = (u, v, h = 0.8) => { const [p, q] = rot(a * h, u * k, v * k); return [x + p, y + q]; }, skin = { base: c.base, back: c.back, belly: c.base, backAt: -0.6 };
  flesh([[...at(-2.4, -1.4), 4.3 * k], [...at(0.6, -2.2), 4.2 * k]], skin, { fur: SKIN, seam: true, u: 3 });   // el cráneo, más largo para atrás
  for (const [u, v, m, n] of [[-3.6, -3.4, -7.6, 3.4], [-2.6, -4.6, -8, -0.4], [-1.6, -5.4, -6, -5.8], [-0.2, -5.8, -2.6, -9]]) limb(...at(u, v), ...at(m, n), 2 * k, 1 * k, c.hair, 0);   // los mechones que le quedan
  { const [u, v] = at(-3.6, -4.2); voval(u, v, 2.3 * k, 2 * k, { base: c.spot }); voval(u - 0.2 * k, v - 0.4 * k, 1.2 * k, 0.9 * k, { base: c.glow }); }
  { const [u, v] = at(-2.6, 0.7); voval(u, v, 1.4 * k, 1.7 * k, { base: c.ear }); voval(u + 0.2 * k, v + 0.2 * k, 0.6 * k, 0.8 * k, { base: c.inEar }); }
  if (g > 0.1) { const [u, v] = at(2, 2.2 + g * 1.4); voval(u, v, 3 * k, (0.8 + g * 2.2) * k, { base: '#4a1a22' }); if (g > 0.45) { const [p, q] = at(1.4, 3.4 + g * 2); voval(p, q, 1.7 * k, 0.8 * k, { base: '#b05a62' }); } }
  flesh([[...at(-1.2, 3 + g * 1.6), 2.3 * k], [...at(1.6, 4.4 + g * 2.8), 3 * k], [...at(3.8, 4 + g * 2.8), 2.5 * k]], { base: c.jaw, back: c.jaw, belly: shade(c.jaw, 0.86) }, { fur: SKIN, seam: true });   // la mandíbula, que le sobra
  { const [u, v] = at(2.4, 0.7); voval(u, v, 2.6 * k, 1.6 * k, { base: c.muzzle }); }
  { const [u, v] = at(4.2, 0.1); voval(u, v, 1.5 * k, 1.3 * k, { base: c.nose }); }                              // la nariz ancha y torcida
  if (g > 0.1) for (const [u, l] of [[1.4, 0.9], [3.2, 1.3]]) { const [p, q] = at(u, 1.8), [r, s] = at(u, 1.8 + l); limb(p, q, r, s, 1.1 * k, 0.8 * k, c.tooth, 0); }
  for (const [u, l] of [[0.8, 1.3], [2.6, 1], [4.6, 2]]) { const [p, q] = at(u, 2.9 + g * 2.5), [r, s] = at(u + 0.2, 2.9 - l + g * 2.5); limb(p, q, r, s, 1.1 * k, 0.7 * k, c.tooth, 0); }   // los dientes de abajo, disparejos
  { const [u, v] = at(1.9, -1.2); voval(u, v, 1.9 * k, 1.5 * k, { base: '#2c1a26' }); if (B.shut) limb(...at(0.6, -1), ...at(3.2, -0.9), 1.4 * k, 1.2 * k, c.muzzle, 0); else { const X = Math.round(u - 0.8), Y = Math.round(v - 0.7); R(X, Y, 2, 2, '#f4e8ee'); px(X + 1, Y, c.iris); px(X + 1, Y + 1, c.iris); } }   // el ojo sano, demasiado abierto
  limb(...at(-0.6, -3.2), ...at(4.2, -2.2), 2.6 * k, 2 * k, c.brow, 0.1);                                        // el arco de las cejas, salido
}
head.snout = [2, 1.8, 2, 3.8, 3];

// ---- las posturas ----
const up = (o = {}) => ({ h: 1, f: 1, legs: 'rear', hand: [5, 24], dx: [-1.4, 4.6], head: [6.2, -1.8], snout: 0.12, tail: TAIL, ...o });
const POSE = {
  stand: up(), walk: up({ h: 0.95, f: 0.95, dx: [-1.6, 6], head: [6.6, -1], snout: 0.18 }), run: up({ h: 0.86, f: 0.84, dx: [-3, 10], head: [7, -0.6], snout: 0.08, fast: true }), flee: up({ h: 0.86, f: 0.84, dx: [-3, 10], head: [7, -0.6], snout: 0.08, fast: true }),
  alert: up({ h: 1.02, f: 1.03, dx: [-1, 3], head: [5.4, -3.4], snout: -0.05 }), stalk: up({ h: 0.84, f: 0.8, dx: [-2.4, 8], head: [7, 0] }), guard: up({ h: 0.92, f: 0.9, dx: [-2, 6.6], head: [6.8, -1], snout: 0.05, fast: true }),
  smash: up({ h: 0.95, f: 0.93, dx: [-1.6, 6], head: [6.4, -1.4], fast: true }), hurl: up({ h: 0.98, f: 0.98, dx: [-1.4, 3], head: [5.6, -2], fast: true }), stoop: up({ h: 0.6, f: 0.62, dx: [-5, 9], fx: [1, 0], head: [6.6, 1], snout: 0.5, fast: true }),
  roar: up({ h: 1.02, f: 1.04, dx: [0, -0.6], head: [4, -4], snout: -0.6, fast: true }), ache: up({ h: 0.76, f: 0.72, dx: [-2.6, 6], fx: [1, 0], head: [5, 1], snout: 0.55, fast: true }), look: up({ h: 0.98, f: 0.97, dx: [-1.4, 5], head: [6.2, -1], snout: 0.3 }),
  gaze: up({ h: 0.94, f: 0.9, dx: [-1.8, 6.6], head: [6.8, -0.4], snout: 0.1 }), writhe: up({ h: 0.7, f: 0.68, dx: [-2.4, 5], fx: [1.4, 0], head: [5, 0.6], snout: 0.5, fast: true }),
  eat: up({ h: 0.5, f: 0.54, dx: [-6, 7], fx: [3, 0], head: [5.6, 1.4], snout: 0.4, hand: [9, 12] }), drink: up({ h: 0.46, f: 0.42, dx: [-7, 10], fx: [1, 0], head: [6.4, 4], snout: 0.9, hand: [9, 11] }),
  lie: up({ h: 0.34, f: 0.56, dx: [-5, -1], fx: [9, 0], head: [5, -0.6], snout: 0.35, hand: [8, 14] }), sleep: { h: 0.34, f: 0.3, legs: 'rear', dx: [-9, 9], fx: [-2, 0], head: [6, 3], snout: 0.3, hand: [8, 6], tail: TAIL, sag: -1 },
  reel: up({ h: 0.94, f: 0.96, dx: [-1, -2], head: [3, -3], snout: -0.3, fast: true }), swim: { h: 0.5, f: 0.6, dx: [-5, 6], legs: 'paddle', head: [6, -3.4], snout: -0.05, tail: TAIL },
};
Object.assign(POSE, { graze: POSE.stoop, root: POSE.stoop, browse: POSE.alert, reach: POSE.alert, dig: POSE.stoop, bite: POSE.smash, butt: POSE.smash, rear: POSE.roar, lick: POSE.stand, listen: POSE.alert, sniff: POSE.alert, held: { ...POSE.stand, legs: 'hang' }, sink: POSE.guard, cower: POSE.ache, low: POSE.stalk, tall: POSE.alert, rub: POSE.stand, crow: POSE.roar, proud: POSE.alert });

// { legs, pal } vienen de beasts.js, que es quien lo pone en su lista. El brazo lejano es el flaco: tiene sus propias medidas.
export const engendroDef = ({ legs, pal }) => ({
  W: 104, H: 72, hipX: -1.4, shX: 1.6, hipH: 19, shH: 35.5, r: [6.6, 7.4, 8.8, 8.6], bk: [0, 0.02, 0.05, 0.05], neck: [2.6, -0.4], neckR: 4.6, headR: 5, fur: SKIN,
  legs: legs(-1.4, 1.6, { a: 9.4, b: 8.2, c: 3, w: 8, w2: 6, paw: 9, m: 10, dy: 1.4 }, { a: 15, b: 14.4, c: 3, w: 10, w2: 9, paw: 9, m: 14, dy: 1.4 }).map(L => ({ ...L, ...(L.front && !L.near && { a: 8.4, b: 8.4 }), dx: L.near ? (L.front ? -2.6 : -1) : (L.front ? 4.4 : 2.4), draw: L.front ? arm : leg })),
  gaits: { walk: { duty: 0.68, offs: [0, 0.42, 0.42, 0], stride: 9, lift: 2, bob: 1.9 }, run: { duty: 0.46, offs: [0, 0.42, 0.42, 0], stride: 15, lift: 4.4, bob: 2.6 } },   // renguea: un paso corto y uno largo
  tail: { root: [-2, 0], n: 1, len: 0.4, w: [1, 1], rest: TAIL, k: 12, grav: 10, col: (i, n, c) => c.back },
  pose: POSE, head, under: (B, P) => { if (B.held?.stick != null) { const L = B.legs[3]; trunk(L.fx, L.fy, B.held.stick, P.k ?? 1); } hump(B, P); }, over, neckCol: { bellyAt: 0.8 },
  pal: skin => { const c = mix(skin, '#8a8f86', 0.26); return pal(c, { back: mix(c, '#7a5568', 0.3), belly: mix(c, '#e8d2c0', 0.14), bellyAt: 0.45, limb: mix(c, '#fff2e4', 0.05), limb2: c, far: shade(c, 0.66), paw: c, farPaw: shade(c, 0.6), hand: mix(c, '#a0605c', 0.24), farHand: shade(mix(c, '#a0605c', 0.2), 0.68), knuckle: mix(c, '#c4685c', 0.45), nail: mix(c, '#3a2c28', 0.6),
    rag: '#6d6250', farRag: '#474034', shirt: '#9a8b6c', vein: mix(c, '#8c3f86', 0.55), spot: '#8a4a86', glow: '#e07ac8', bone: mix(c, '#f0dcc0', 0.4), boneLow: shade(c, 0.74), jaw: mix(c, '#a8706a', 0.12), muzzle: mix(c, '#8a5a5a', 0.24), nose: mix(c, '#b0605a', 0.36), brow: mix(c, '#5a4048', 0.32), ear: mix(c, '#a86a64', 0.3), inEar: shade(c, 0.6), hair: '#3a2a22', tooth: '#e8dcb4', iris: '#e0389c', rim: shade(c, 0.3) }); },
});
