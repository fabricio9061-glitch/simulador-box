// El cuerpo del Lobizón: el lobo que mutó (world/mutagen.js). Parado mide una vez y media una persona, siempre algo echado para adelante: el pecho ancho y la cintura finita. Sigue
// siendo un lobo: su mismo pelaje, el hocico claro, las orejas paradas y la cola. Lo que le hizo el Mutágeno: los brazos largos con manos de garras negras, la crin que le sale erizada
// de la nuca a la cintura, y los ojos y las venas encendidos. Las patas de atrás apoyan solo los dedos y tienen el talón arriba, como las de cualquier lobo. Para correr baja las manos y
// va en cuatro patas. Medidas en puntos del dibujo; una persona mide 21.
import { R, px, tri } from './rig-kit.js?v=915';
import { flesh, limb, voval } from './flesh.js?v=915';
import { mix, shade, rot } from './body.js?v=915';

const FUR = { n: 0.32, e: 0.8, s: 2.6 }, SHAG = { n: 0.4, e: 1.1, s: 2.4 };
const TAIL = { rest: [2.9, 2.6, 2.3, 2.1, 2], run: [2.85, 2.85, 2.9, 3, 3.1], low: [2.3, 1.9, 1.7, 1.6, 1.6], up: [2.7, 2.6, 2.6, 2.7, 2.8], lie: [2.9, 3, 3.1, 3.2, 3.3], curl: [2.4, 1.6, 0.8, 0.3, 0.1] };
const lerp = (a, b, k) => a + (b - a) * k;

// ---- los brazos y las patas ----
function hand(P, x, y, a, near, open) {                                     // la palma y las tres garras, que siguen al brazo
  const C = P.col, k = P.k ?? 1, skin = near ? C.paw : C.farPaw; voval(x, y, 1.7 * k, 1.5 * k, skin);
  for (const [v, l] of [[-1.1, 2.4], [0, 2.8], [1.1, 2.3]]) { const b = a + v * (open ? 0.34 : 0.16), bx = x + Math.cos(b) * k - Math.sin(a) * v * 0.7 * k, by = y + Math.sin(b) * k + Math.cos(a) * v * 0.7 * k, ex = bx + Math.cos(b) * l * 0.7 * k, ey = by + Math.sin(b) * l * 0.7 * k; limb(bx, by, ex, ey, 1.2 * k, 1 * k, skin, near ? 0 : -0.5); limb(ex, ey, ex + Math.cos(b + 0.25) * 1.7 * k, ey + Math.sin(b + 0.25) * 1.7 * k, 1 * k, 0.6 * k, near ? C.claw : C.farClaw, 0); }
}
function arm(P, L, J, near, hx, hy, kx, ky, ex, ey, fx, fy) {
  const C = P.col, b = near ? 0 : -0.55, c = near ? C.limb : C.far, c2 = near ? C.limb2 : C.far, k = P.k ?? 1, down = !L.air && fy > -1.6 * k, a = down ? 0.25 : Math.atan2(fy - ey, fx - ex);
  flesh([[hx, hy, 3.7 * k], [lerp(hx, kx, 0.5), lerp(hy, ky, 0.5), 2.7 * k], [kx, ky, 2 * k]], { base: c, back: c, belly: shade(c, 0.9) }, { bias: b, fur: SHAG, u: 5, seam: near });
  flesh([[kx, ky, 2 * k], [lerp(kx, ex, 0.45), lerp(ky, ey, 0.45), 2.35 * k], [ex, ey, 1.4 * k]], { base: c2, back: c2, belly: shade(c2, 0.9) }, { bias: b, fur: SHAG, u: 14, seam: near });
  hand(P, ex + Math.cos(a) * 1.3 * k, down ? fy - 1.1 * k : ey + Math.sin(a) * 1.3 * k, a, near, !down);
}
function leg(P, L, J, near, hx, hy, kx, ky, ex, ey, fx, fy) {
  const C = P.col, b = near ? 0 : -0.55, c = near ? C.base : C.far, c2 = near ? C.limb2 : C.far, k = P.k ?? 1, skin = near ? C.paw : C.farPaw, up = L.air || L.lift > 0.2;
  const X = fx + 0.3 * k, Y = fy - 1.1 * k, KX = kx + 2.6 * k, HX = lerp(ex, fx, 0.2) - 3.2 * k, HY = Math.min(ey, fy - 5.6 * k);   // la rodilla para adelante y el talón arriba, atrás
  flesh([[KX, ky, 2.1 * k], [lerp(KX, HX, 0.45), lerp(ky, HY, 0.45), 1.8 * k], [HX, HY, 1.2 * k]], { base: c2, back: c2, belly: shade(c2, 0.9) }, { bias: b, fur: SHAG, u: 20, seam: near });
  flesh([[HX, HY, 1.35 * k], [X - 0.8 * k, Y, 1.25 * k]], { base: c2 }, { bias: b, plain: true });
  flesh([[X - 1.2 * k, Y, 1.25 * k], [X + 2.2 * k, Y + 0.15 * k, 1.05 * k]], { base: skin }, { bias: b, plain: true });
  if (!up || near) for (const v of [1.4, 2.8]) limb(X + v * k, Y + 0.4 * k, X + (v + 1.2) * k, Y + 1 * k, 0.9 * k, 0.6 * k, near ? C.claw : C.farClaw, 0);
  flesh([[hx, hy, 3.3 * k], [lerp(hx, KX, 0.5), lerp(hy, ky, 0.5), 3.1 * k], [KX, ky, 2.1 * k]], { base: c, back: c, belly: shade(c, 0.92) }, { bias: b, fur: FUR, u: 9 });
}

// ---- la crin y la cabeza ----
function mane(B, P) {                                                       // va detrás del cuerpo: puntas erizadas de la nuca a la cintura
  const k = P.k ?? 1, c = P.col, S = [B.spine[1], B.spine[2], B.spine[3], B.nb ?? B.head];
  for (let i = 0; i < 10; i++) {
    const u = 0.35 + i * 0.27, j = Math.min(2, Math.floor(u)), f = u - j, a = S[j], b = S[j + 1], dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, r = [P.r[1], P.r[2], P.r[3], P.neckR][j] * 0.72, x = a[0] + dx * f + dy / n * r, y = a[1] + dy * f - dx / n * r, l = (3.2 + (i * 7 % 3) * 0.8 + (i > 4 ? 1.3 : 0)) * k * (B.bris ? 1.25 : 1);
    const ux = dy / n * 0.86 - dx / n * 0.5, uy = -dx / n * 0.86 - dy / n * 0.5; tri(x - dx / n * 1.5 * k, y - dy / n * 1.5 * k, x + dx / n * 1.5 * k, y + dy / n * 1.5 * k, x + ux * l, y + uy * l, i % 2 ? c.mane : c.maneHi);
  }
}
function chest(B, P) {                                                      // el pecho claro, y las venas que le dejó el químico
  const k = P.k ?? 1, c = P.col, [x, y] = B.spine[3], [u, v] = B.spine[2], dx = x - u, dy = y - v, n = Math.hypot(dx, dy) || 1, nx = -dy / n, ny = dx / n;
  for (const [f, w, l] of [[0.1, 0.1, 2.1], [0.55, 0.35, 1.7], [-0.5, 0.2, 1.5]]) { const X = u + dx * f + nx * w * P.r[2], Y = v + dy * f + ny * w * P.r[2]; limb(X, Y, X + (dx / n * 0.5 + nx) * l * k, Y + (dy / n * 0.5 + ny) * l * k, 0.9 * k, 0.6 * k, c.vein, 0); }
}
function head(B, P, x, y, a) {
  const c = P.col, k = P.k ?? 1, g = Math.max(0, B.gape), at = (u, v, h = 1) => { const [p, q] = rot(a * h, u * k, v * k); return [x + p, y + q]; }, open = g * 0.6, jaw = (u, v) => { const [p, q] = rot(open, u, v); return at(p - 0.4, q + 0.9); };
  const ear = (u, v, w, col, inn) => { const f = B.flat || B.earF, [p, q] = at(u - 1.1, v), [r, s] = at(u + 1.1, v - 0.2), [m, n] = at(u - (f ? 2.8 : 0.9), v - (f ? 1.8 : 4.6)); tri(p, q, r, s, m, n, col); if (inn) { const [e1, e2] = at(u - 0.4, v - 0.2), [i1, i2] = at(u + 0.6, v - 0.3), [t1, t2] = at(u - (f ? 1.9 : 0.6), v - (f ? 1.2 : 3)); tri(e1, e2, i1, i2, t1, t2, inn); } };
  ear(0.7, -2.1, 1, c.far);
  flesh([[...jaw(-0.6, 0.9), 1.5 * k], [...jaw(2.4, 0.8), 1.2 * k], [...jaw(5, 0.5), 0.75 * k]], { base: c.jaw, back: c.jaw, belly: shade(c.jaw, 0.85) }, { plain: true });
  if (g > 0.12) {
    flesh([[...at(0.8, 1 + g * 0.5), (0.4 + g * 0.8) * k], [...at(3.6, 0.9 + g * 1.1), (0.3 + g * 0.7) * k]], { base: '#5a1f26' }, { plain: true }); if (g > 0.4) limb(...jaw(1, 0), ...jaw(4, -0.1), 1 * k, 0.7 * k, '#c0646a', 0);
    for (const [u, l] of [[2, 0.9], [4.4, 1.5]]) { const [p, q] = jaw(u, 0.1), [r, s] = jaw(u, -l); limb(p, q, r, s, 0.9 * k, 0.4 * k, c.tooth, 0); }
  }
  flesh([[...at(-1.7, 0.4), 3 * k], [...at(-0.1, -0.5), 2.8 * k], [...at(1.6, -0.3), 2.1 * k]], { base: c.base, back: c.crown, belly: c.cheek, backAt: -0.3, bellyAt: 0.4 }, { fur: { n: 0.34, e: 0.6, s: 2 }, seam: true, u: 3 });   // el cráneo y los cachetes peludos
  flesh([[...at(1.2, 0.2), 1.85 * k], [...at(3.8, 0.35), 1.35 * k], [...at(6, 0.4), 1.05 * k]], { base: c.muzzle, back: c.base, belly: c.muzzle, backAt: -0.25 }, { plain: true });   // el hocico
  if (g > 0.12) for (const [u, l] of [[2.6, 0.9], [4, 0.8], [5.3, 1.7]]) { const [p, q] = at(u, 1.2), [r, s] = at(u, 1.2 + l); limb(p, q, r, s, 0.9 * k, 0.4 * k, c.tooth, 0); }
  { const [u, v] = at(6.7, -0.2); voval(u, v, 0.95 * k, 0.8 * k, c.nose); }
  ear(-0.9, -2, 1, c.crown, c.inEar);
  { const [u, v] = at(0.9, -1.7), [p, q] = at(2.7, -0.9); limb(u, v, p, q, 1.2 * k, 0.9 * k, c.brow, 0); }                                          // el ceño
  { const [u, v] = at(1.9, -0.7), X = Math.round(u - 0.5), Y = Math.round(v - 0.5); if (B.shut) R(X, Y, 2, 1, c.brow); else { R(X, Y, 2, 1, c.iris); px(X + 1, Y, '#ffe6fa'); } }
}
head.snout = [2, 1.4, 1.4, 6, 3];

// ---- las posturas ----
const up = (o = {}) => ({ h: 1, f: 1, legs: 'rear', hand: [2.4, 15], dx: [-0.6, 2.2], head: [3.6, -1.6], snout: 0.12, tail: TAIL.rest, ...o });
const POSE = {
  stand: up(), walk: up({ h: 0.96, f: 0.95, dx: [-0.8, 3.4], head: [4, -1], snout: 0.18 }),
  run: { h: 0.62, f: 0.46, dx: [-4.6, 7], fx: [-4.5, 8.5], head: [4.4, -1.4], snout: 0.1, tail: TAIL.run, fast: true },
  flee: { h: 0.62, f: 0.46, dx: [-4.6, 7], fx: [-4.5, 8.5], head: [4.4, -1.2], snout: 0.1, tail: TAIL.low, fast: true },
  stalk: up({ h: 0.72, f: 0.62, dx: [-2.6, 6], fx: [0.4, 0], head: [4.4, 0], snout: 0.16, tail: TAIL.run, hand: [5, 9] }),
  alert: up({ h: 1.02, f: 1.03, dx: [-0.4, 1], head: [2.8, -2.8], snout: -0.05, tail: TAIL.up }), sniff: up({ h: 0.94, f: 0.9, dx: [-0.8, 4], head: [4, -1.6], snout: -0.3 }),
  guard: up({ h: 0.88, f: 0.84, dx: [-1.4, 4.4], head: [4.2, -0.8], snout: 0.05, tail: TAIL.up, fast: true }), claw: up({ h: 0.95, f: 0.94, dx: [-0.6, 3], head: [3.8, -1.4], fast: true }), maul: up({ h: 0.92, f: 0.86, dx: [-1, 4.6], head: [4.6, 0.6], snout: 0.3, fast: true }),
  leap: { h: 0.95, f: 0.72, dx: [-6, 6.4], legs: 'hang', head: [4.8, -1], snout: 0, tail: TAIL.run, fast: true },
  howl: up({ h: 1.03, f: 1.04, dx: [0.4, -0.6], head: [1.4, -4], snout: -1.05, tail: TAIL.low, hand: [5, 9] }), mark: up({ h: 1.02, f: 1.02, dx: [-0.4, 1.6], head: [2.6, -2.6], snout: -0.2, hand: [8, -4] }),
  writhe: up({ h: 0.7, f: 0.7, dx: [-1.6, 3], fx: [1, 0], head: [2.6, -0.8], snout: 0.4, hand: [4, -2], fast: true }),
  eat: up({ h: 0.5, f: 0.44, dx: [-4, 6], fx: [0.6, 0], head: [4.4, 4.6], snout: 0.9, hand: [6, 8], tail: TAIL.low }), drink: up({ h: 0.5, f: 0.4, dx: [-4.4, 6.4], fx: [0.4, 0], head: [4.4, 4.4], snout: 0.9, hand: [4, 9] }),
  lie: up({ h: 0.34, f: 0.52, dx: [-3, 0], fx: [5, 0], head: [3, -1.6], snout: 0.2, hand: [5, 9], tail: TAIL.lie }), sleep: { h: 0.32, f: 0.24, legs: 'rear', dx: [-6, 6], fx: [-1, 0], head: [3.6, 1.6], snout: 0.3, hand: [5, 4], tail: TAIL.curl, sag: -0.8 },
  swim: { h: 0.5, f: 0.52, dx: [-4, 5], legs: 'paddle', head: [3.4, -3], snout: -0.02, tail: TAIL.run },
};
Object.assign(POSE, { graze: POSE.eat, root: POSE.eat, dig: POSE.eat, browse: POSE.alert, reach: POSE.mark, bite: POSE.maul, butt: POSE.claw, rear: POSE.mark, lick: POSE.stand, listen: POSE.alert, held: { ...POSE.stand, legs: 'hang' }, sink: POSE.guard, cower: POSE.writhe, low: POSE.stalk, tall: POSE.alert, rub: POSE.stand, crow: POSE.howl, proud: POSE.alert, smash: POSE.claw });

// { legs, pal } vienen de beasts.js, que es quien lo pone en su lista.
export const lobizonDef = ({ legs, pal }) => ({
  W: 64, H: 50, hipX: -0.8, shX: 1, hipH: 17, shH: 28, r: [3.3, 3, 4.8, 5.6], bk: [0, 0.02, 0.05, 0.05], neck: [2, -2.4], neckR: 4, headR: 3.4, fur: FUR,
  legs: legs(-0.8, 1, { a: 7, b: 7.4, c: 4, w: 5, w2: 3, paw: 5, m: 8, dy: 1 }, { a: 8, b: 7.8, c: 2.2, w: 4, w2: 3, paw: 3, m: 6, dy: 0.8 }).map(L => ({ ...L, dx: L.near ? (L.front ? -0.8 : -0.4) : (L.front ? 1.6 : 0.8), draw: L.front ? arm : leg })),
  gaits: { walk: { duty: 0.62, offs: [0, 0.5, 0.5, 0], stride: 8.4, lift: 2.4, bob: 0.8 }, run: { duty: 0.36, offs: [0, 0.12, 0.5, 0.62], stride: 17, lift: 4, bob: 1.8, beats: 1, flex: 2.6, rock: 1.4 } },
  tail: { root: [-2.6, -0.6], n: 5, len: 2.9, w: [3, 4, 5, 4, 2], rest: TAIL.rest, k: 8, grav: 40, col: (i, n, c) => (i === n ? c.maneLow : c.back) },
  pose: POSE, head, under: mane, over: chest, neckCol: { bellyAt: 0.5 },
  pal: c => pal(c, { back: shade(c, 0.74), belly: mix(c, '#e8e0cf', 0.42), bellyAt: 0.42, limb: mix(c, '#4a4650', 0.16), limb2: mix(c, '#3a363e', 0.3), far: shade(c, 0.6), paw: '#4a4348', farPaw: '#332e34', claw: '#e4dccb', farClaw: '#9a9288', muzzle: mix(c, '#efe7d6', 0.5), jaw: mix(c, '#efe7d6', 0.36), nose: '#1d191d', brow: shade(c, 0.42),
    cheek: mix(c, '#efe7d6', 0.36), crown: shade(c, 0.7), inEar: mix(c, '#a86a72', 0.55), mane: shade(c, 0.34), maneHi: shade(c, 0.5), maneLow: shade(c, 0.4), tooth: '#f4ecd8', iris: '#f07ad8', vein: mix(c, '#b24a9c', 0.6), rim: shade(c, 0.32) }),
});
