// El cuerpo del coloso: el gorila que mutó (world/mutagen.js). Las medidas son las de un gorila (beasts.js) y se agrandan con el tamaño (SPECIES.scale), así
// mientras crece se lo ve pasar por todos los tamaños del medio. Lo propio, dibujado a su escala: la melena rojiza de los hombros y de los antebrazos,
// las placas de hueso que le salieron en el lomo, la cresta de hueso de la frente, los dos colmillos de abajo, los puños y las manchas violetas del químico.
// Los píxeles miden lo mismo que en todos los demás: un gigante tiene más, no más grandes.
import { R, px } from './rig-kit.js?v=674';
import { flesh, limb, voval } from './flesh.js?v=674';
import { mix, shade, rot } from './body.js?v=674';
import { hurt } from './hurt-now.js?v=674';

const FUR = { n: 0.34, e: 1.5, s: 5 }, TAIL = { rest: [2.4, 2.4] };
const K = P => (P.k ?? 1) ** 2;                                           // cuántas veces más grande que el gorila (bodies.js guarda la raíz)
// Las placas: [entre qué dos puntos del lomo, a qué altura entre ellos, largo, inclinación].
const PLATES = [[0, 0.1, 2.2, -0.5], [0, 0.85, 3, -0.4], [1, 0.75, 3.6, -0.3], [2, 0.55, 3.8, -0.22], [2, 1.12, 2.7, -0.05]];
function plates(B, P) {
  const k = K(P), c = P.col, bone = { base: c.bone, back: c.bone, belly: c.boneLow };
  for (const [i, t, len, lean] of PLATES) {
    const a = B.spine[i], b = B.spine[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, r = P.r[i] + (P.r[i + 1] - P.r[i]) * Math.min(1, t), ux = dy / n, uy = -dx / n;   // para afuera del lomo
    const x = a[0] + dx * t, y = a[1] + dy * t, w = Math.atan2(uy, ux) + lean, r0 = r * 0.82, r1 = r + len * k * 0.62;
    flesh([[x + ux * r0, y + uy * r0, 1.25 * k], [x + ux * r0 + Math.cos(w) * (r1 - r0) * 0.5, y + uy * r0 + Math.sin(w) * (r1 - r0) * 0.5, 0.85 * k], [x + ux * r0 + Math.cos(w) * (r1 - r0), y + uy * r0 + Math.sin(w) * (r1 - r0), 0.28 * k]], bone, {});
  }
}
// Los bultos violetas que le dejó el químico: [entre qué dos puntos, a qué altura, de la panza (1) al lomo (-1), tamaño].
const LUMPS = [[0, 0.5, 0.05, 1.05], [0, 1, -0.42, 0.62], [1, 0.55, 0.3, 0.8], [1, 0.05, 0.62, 0.5]];
function over(B, P) {
  const k = K(P), c = P.col;
  for (const [i, t, v, s] of LUMPS) {
    const a = B.spine[i], b = B.spine[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, r = P.r[i], x = a[0] + dx * t - dy / n * v * r, y = a[1] + dy * t + dx / n * v * r;
    const H = hurt()?.hole; if (H && Math.hypot((x - H[0]) / (H[2] + s * k), (y - H[1]) / (H[3] + s * k)) < 1.1) continue;   // zombie: donde tiene el costado abierto ya no hay bultos
    voval(x, y, s * 1.35 * k, s * 1.1 * k, { base: c.spot }); voval(x + 0.1 * k, y - 0.12 * k, s * 0.72 * k, s * 0.55 * k, { base: c.glow });
  }
  mane(B, P);
}
function mane(B, P) {                                                      // el pelo largo y rojizo de los hombros y la nuca
  const k = K(P), c = P.col, [sx, sy] = B.spine[3], [hx, hy] = B.head, m = { base: c.mane, back: c.maneHi, belly: c.maneLow, backAt: -0.55, bellyAt: 0.35 };
  flesh([[sx - 2.6 * k, sy - 1.6 * k, 3 * k], [sx + 0.2 * k, sy - 1.1 * k, 4.3 * k], [(sx + hx) / 2, (sy + hy) / 2 - 0.2 * k, 3.7 * k]], m, { fur: { n: 0.4, e: 2.4, s: 4 } });
}
function head(B, P, x, y, a) {
  const k = K(P), c = P.col, g = Math.max(0, B.gape), at = (u, v, h = 0.45) => { const [p, q] = rot(a * h, u * k, v * k); return [x + p, y + q]; };
  const skin = { base: c.muzzle, back: c.muzzle, belly: c.jaw }, bone = { base: c.bone, back: c.bone, belly: c.boneLow };
  { const [u, v] = at(-1.6, -1.7); voval(u, v, 2.9 * k, 2.8 * k, { base: c.mane, back: c.maneHi, belly: c.base }, {}); }   // la coronilla
  const [jx, jy] = at(1.5 - g * 0.5, 2.1 + g * 1.7);
  voval(jx, jy, 2.1 * k, 1.35 * k, skin);                                  // la mandíbula
  voval(x, y, 3.3 * k, 3.2 * k, { base: c.base, back: c.crown, belly: c.cheek, backAt: -0.4, bellyAt: 0.4 }, { seam: true });
  { const [u, v] = at(-1.5, 0.3); voval(u, v, 0.8 * k, 0.95 * k, { base: c.ear }); voval(u + 0.1 * k, v + 0.1 * k, 0.4 * k, 0.5 * k, { base: c.inEar }); }
  { const [u, v] = at(1.5, -0.35); voval(u, v, 1.75 * k, 1.35 * k, skin); }                                          // alrededor de los ojos
  if (g > 0.12) { const [u, v] = at(2, 1.7 + g * 0.9); voval(u, v, 1.7 * k, (0.5 + g * 1.15) * k, { base: '#5e2430' }); const [p, q] = at(1.6, 2.2 + g * 1.4); voval(p, q, 1 * k, 0.45 * k, { base: '#b05a62' }); }
  { const [u, v] = at(2.1, 0.85); voval(u, v, 1.95 * k, 1.25 * k, skin); }                                          // el hocico
  if (g > 0.12) for (const u of [1.3, 2.4]) { const [p, q] = at(u, 1.85); limb(p, q, p, q + 0.55 * k, 0.5 * k, 0.3 * k, c.bone, 0); }
  { const [u, v] = at(3.1, 0.25); voval(u, v, 0.62 * k, 0.5 * k, { base: c.nose }); }
  for (const [u, s] of [[2.9, 0.9], [1.3, 1.05]]) { const [p, q] = at(u, 2.35 + g * 1.5), [r, t] = at(u + 0.45, 0.65 + g * 1.4); limb(p, q, r, t, s * k, 0.32 * k, c.bone, 0); }   // los colmillos de abajo, para arriba
  const [ex, ey] = at(1.95, -0.6), E = Math.max(1, Math.round(0.5 * k)); voval(ex, ey, 0.85 * k, 0.55 * k, { base: '#2a1a28' });
  if (B.shut) R(Math.round(ex - 0.6 * k), Math.round(ey), Math.max(2, Math.round(1.2 * k)), 1, c.lid);
  else { R(Math.round(ex - E / 2 + 0.15 * k), Math.round(ey - E / 2), E, Math.max(1, E), c.iris); px(Math.round(ex + 0.15 * k), Math.round(ey - E / 2), '#ffe6fa'); }
  { const [u, v] = at(-1.3, -2.7), [p, q] = at(0.9, -2), [r, t] = at(2.9, -1.45); for (const [m, n, l] of [[-0.6, -2.7, 1.7], [0.7, -2.4, 1.5], [1.9, -1.95, 1.1]]) { const [f, h] = at(m, n), [i, j] = at(m - 0.55, n - l); limb(f, h, i, j, 1 * k, 0.3 * k, c.bone, 0); } flesh([[u, v, 0.3 * k], [p, q, 0.62 * k], [r, t, 0.55 * k]], bone, {}); }   // la cresta de hueso, con sus puntas
  if (B.leaf) {                                                            // el pedazo de árbol que lleva en la mano
    const L = B.legs[3], X = L.fx, Y = L.fy; limb(X - 2.6 * k, Y + 0.9 * k, X + 2.4 * k, Y - 1.2 * k, 0.9 * k, 0.6 * k, '#7a5638', 0);
    for (const [u, v, r] of [[3, -1.8, 1.7], [1.9, -2.7, 1.3], [4, -0.8, 1.2]]) voval(X + u * k, Y + v * k, r * k, r * 0.85 * k, { base: '#5f9e45', back: '#7fb84a', belly: '#3f7a3c' });
    voval(X, Y, 1.5 * k, 1.3 * k, { base: c.paw });
  }
}
head.snout = [1.9, 1.5, 0.9, 3.8, 3.4];

// Parado en dos patas el lomo le queda más corto y ancho que al gorila: es puro pecho.
const upright = O => Object.fromEntries(Object.entries(O).map(([n, p]) => [n, p.f > 1.3 ? { ...p, f: p.f * 0.9 } : p]));
// { legs, pal, poses, WALK, GALLOP, gorillaPoses } vienen de beasts.js, que es quien lo pone en su lista.
export const colosoDef = ({ legs, pal, poses, WALK, GALLOP, gorillaPoses }) => ({
  W: 66, H: 48, big: true, giant: true, hipX: -5.8, shX: 5.6, hipH: 8.6, shH: 13.2, r: [5, 5.4, 6.4, 6.8], bk: [-0.06, -0.02, 0.04, 0.1], neck: [2, -2.4], neckR: 6.2, headR: 6, fur: FUR,
  legs: legs(-6, 5.8, { a: 3, c: 1.8, w: 4.8, w2: 7, paw: 4, m: 17 }, { a: 5.1, c: 1.9, w: 5.6, w2: 9, paw: 3, m: 17 }).map(L => ({ ...L, fist: L.front ? 0.64 : 0.6 })),
  gaits: { walk: WALK(4.6, 1.2), run: GALLOP(8, 2, 1.2) },
  tail: { root: [-3.6, -0.6], n: 1, len: 0.8, w: [2, 2], rest: TAIL.rest, k: 12, grav: 10, col: (i, n, c) => c.back },
  pose: { ...poses(TAIL, { head: [2.8, -1.4], walkHead: [3.4, -0.6], alertHead: [2.4, -2.8], gy: 11, gf: 0.8, df: 0.62, sh: 0.6, sf: 0.42, sx: 4, sn: 0.15 }), ...upright(gorillaPoses(TAIL)) },
  head, under: plates, over, neckCol: { bellyAt: 0.7 },
  pal: c => pal(c, { back: shade(c, 0.9), belly: mix(shade(c, 0.9), '#7a6a6c', 0.3), bellyAt: 0.55, near: mix(c, '#ffffff', 0.05), limb: mix(c, '#93482f', 0.55), limb2: mix(c, '#8e4a34', 0.42), far: shade(c, 0.66), sock: mix(c, '#8e4a34', 0.42), farSock: shade(c, 0.6),
    paw: '#5a4a4c', farPaw: '#3a3036', muzzle: '#776468', jaw: '#62525a', nose: '#31262c', cheek: shade(c, 0.94), crown: mix(c, '#8e4a34', 0.35), ear: '#6a565a', inEar: '#40343a', lid: '#54424a', iris: '#f07ad8', spot: '#7c3f7c', glow: '#dc6cc4',
    mane: mix(c, '#93482f', 0.62), maneHi: mix(c, '#b8643c', 0.68), maneLow: mix(shade(c, 0.8), '#6e3428', 0.5), bone: '#d9c9a6', boneLow: '#a58e72', rim: '#1f1a20' }),
});
