// El cuerpo del Socavón: el enano que mutó (world/mutagen.js). Más ancho que alto, sin cuello: la cabeza le sale de entre los hombros, casi en el pecho. Los brazos son dos columnas de roca
// que terminan en manos de topo, anchas y con uñas como picos. Del enano le queda la cara, la nariz grande, la barba, que ahora son hilos de piedra como los de una cueva, y el cinturón.
// Del Mutágeno, los cristales rosados que le crecieron en el lomo. Le crece musgo arriba. B.glow: cuántas piedras más le salieron de las heridas (eth.crust, ai/socavon.js).
// Medidas en puntos del dibujo; un enano mide 17.
import { R, px } from './rig-kit.js?v=891';
import { flesh, limb, voval } from './flesh.js?v=891';
import { mix, shade, rot } from './body.js?v=891';
import { hurt } from './hurt-now.js?v=891';
import { crystal, rock, slab } from './stone-art.js?v=891';
import { folkPoses } from './folk-acts.js?v=891';

const ROCKY = { n: 0.34, e: 0.3, s: 3.6 }, lerp = (a, b, k) => a + (b - a) * k;

// ---- la mano de topo ---- la palma ancha y las uñas como picos
function spade(P, x, y, a, near) {
  const C = P.col, k = P.k ?? 1, c = near ? C.stone : C.farStone, n = near ? C.claw : C.farClaw, p = (u, v) => [x + (Math.cos(a) * u - Math.sin(a) * v) * k, y + (Math.sin(a) * u + Math.cos(a) * v) * k];
  for (const v of [-3.4, -1.1, 1.2, 3.4]) limb(...p(3, v), ...p(8.4 - Math.abs(v) * 0.5, v * 1.15), 2 * k, 0.9 * k, n, near ? 0 : -0.4);
  slab([p(-4, -3.6), p(1.5, -5), p(4.8, -3.4), p(4.8, 3.4), p(1.5, 5), p(-4, 3.6)], c, { top: 0.55, dim: near ? 0 : 1 });
}
function arm(P, L, J, near, hx, hy, kx, ky, ex, ey, fx, fy) {
  const C = P.col, k = P.k ?? 1, a = L.hand ?? Math.atan2(fy - ey, fx - ex), core = near ? C.core : C.farCore, c = near ? C.stone : C.farStone, dim = near ? 0 : 1, o = { dim }, b = near ? 0 : -0.5;
  flesh([[hx, hy, 5.4 * k], [kx, ky, 4 * k]], { base: core }, { fur: ROCKY, bias: b }); flesh([[kx, ky, 4.1 * k], [lerp(kx, ex, 0.5), lerp(ky, ey, 0.5), 5 * k], [ex, ey, 4 * k]], { base: core }, { fur: ROCKY, bias: b });
  const A = Math.atan2(ey - ky, ex - kx), U = Math.atan2(ky - hy, kx - hx);
  rock(lerp(hx, kx, 0.62), lerp(hy, ky, 0.62), 5 * k, 4.6 * k, U, c, 3, o); rock(lerp(kx, ex, 0.5), lerp(ky, ey, 0.5), 7.4 * k, 6.2 * k, A, c, near ? 6 : 8, o); rock(kx, ky, 3.4 * k, 3.2 * k, A, near ? C.dark : C.farStone, 5, o);   // el antebrazo es de una sola roca
  spade(P, ex + Math.cos(a) * 3.6 * k, ey + Math.sin(a) * 3.6 * k, a, near);
  if (near) rock(hx - 0.6 * k, hy - 0.8 * k, 7.2 * k, 6 * k, U - 1.4, C.stone, 9, { top: 0.55 });              // el hombro
}
function leg(P, L, J, near, hx, hy, kx, ky, ex, ey, fx, fy) {
  const C = P.col, k = P.k ?? 1, c = near ? C.stone : C.farStone, o = { dim: near ? 0 : 1 }, b = near ? 0 : -0.5;
  flesh([[hx, hy, 5.6 * k], [kx, ky, 4.8 * k], [fx, fy - 4 * k, 4.4 * k]], { base: near ? C.rag : C.farRag, belly: near ? C.core : C.farCore, bellyAt: 0.7 }, { bias: b, fur: { n: 0.3, e: 0.6, s: 2.4 }, seam: near });
  rock(kx + 0.6 * k, ky, 4.4 * k, 3.8 * k, 0.4, c, 4, o);
  slab([[fx - 5 * k, fy], [fx - 4.6 * k, fy - 3.6 * k], [fx - 1 * k, fy - 5.4 * k], [fx + 3.6 * k, fy - 4.4 * k], [fx + 7 * k, fy - 1.8 * k], [fx + 7 * k, fy]], c, { ...o, top: 0.45 });                    // el pie: un bloque
}

// ---- el lomo ----
function shell(B, P) {
  const k = P.k ?? 1, C = P.col, [x, y] = B.spine[3], [u, v] = B.spine[1], at = (f, d, e = 0) => [lerp(u, x, f) - d * k, lerp(v, y, f) - e * k];
  const Z = [[0.98, 8.6, 9.4, -2.1, 9.4, 3], [0.55, 13, 5.4, -2.6, 8.4, 2.6], [0.12, 11.4, 1.6, -2.9, 6.6, 2.2]]; for (const [f, d, e, a, l, r] of Z) crystal(...at(f, d, e), a, l * k, r * k, C.gem, C.glow);
  crystal(...at(1.1, 2.4, 11), -1.75, 7 * k, 2.2 * k, C.gem, C.glow);
  rock(...at(0, 6, 0), 8 * k, 6.4 * k, 1.3, C.dark, 12); rock(...at(0.5, 7.6, 2.6), 8.8 * k, 7.6 * k, 1, C.stone, 5); rock(...at(1, 5, 4.6), 9.8 * k, 7.8 * k, 0.5, C.stone, 8, { top: 0.45 });
  for (const [f, d, e, r] of [[1.1, 4.6, 10.6, 3.4], [0.72, 11, 8.2, 2.7]]) voval(...at(f, d, e), r * 1.35 * k, r * 0.62 * k, { base: C.moss, back: C.mossHi });   // el musgo
}
const SCARS = [[0.7, 3.6, -1.2, 4.4, 13], [0.2, 1.6, -2, 4, 7], [1.05, -4, 5, 4.6, 10]];
function over(B, P) {
  const k = P.k ?? 1, C = P.col, [x, y] = B.spine[3], [u, v] = B.spine[1], [hx, hy] = B.spine[0], H = hurt()?.hole;
  { const [a, b] = [lerp(u, x, 0.62) + 3.4 * k, lerp(v, y, 0.62)]; if (!(H && Math.hypot(a - H[0], b - H[1]) < H[2] + 5 * k)) rock(a, b, 7 * k, 7 * k, 0.2, C.plate, 6, { top: 0.6 }); limb(a + 2 * k, b - 4 * k, a - 1.4 * k, b - 0.6 * k, 0.9 * k, 0.9 * k, C.crack, 0); limb(a - 1.4 * k, b - 0.6 * k, a + 0.8 * k, b + 3 * k, 0.9 * k, 0.7 * k, C.crack, 0); }
  flesh([[hx - 5.6 * k, hy - 3 * k, 2 * k], [hx + 1 * k, hy - 1.6 * k, 2.2 * k], [hx + 7 * k, hy - 3 * k, 2 * k]], { base: C.belt }, { plain: true });                                       // el cinturón, que todavía aguanta
  { const X = Math.round(hx + 3.4 * k), Y = Math.round(hy - 4 * k), s = Math.max(2, Math.round(4 * k)); R(X, Y, s, s, C.gold); R(X + 1, Y + 1, s - 2, s - 2, C.belt); R(X, Y, s, 1, C.goldHi); }
  for (let i = 0; i < Math.min(3, B.glow ?? 0); i++) { const [f, dx, dy, r, s] = SCARS[i], X = lerp(u, x, f) + dx * k, Y = lerp(v, y, f) + dy * k; rock(X, Y, r * k, r * 0.86 * k, s, C.fresh, s, { top: 0.4 }); limb(X - r * 0.5 * k, Y + r * 0.2 * k, X + r * 0.4 * k, Y - r * 0.4 * k, 0.9 * k, 0.6 * k, C.gem, 0); }   // la piedra que le cerró las heridas
}

// ---- la cabeza ----
function head(B, P, x, y, a) {
  const c = P.col, k = P.k ?? 1, g = Math.max(0, B.gape), at = (u, v, h = 0.75) => { const [p, q] = rot(a * h, u * k, v * k); return [x + p, y + q]; };
  rock(...at(-1.4, -1.2), 6.4 * k, 5.8 * k, a * 0.6, c.stone, 7, { top: 0.4 });                                  // el cráneo
  flesh([[...at(-0.4, 0.6), 4.2 * k], [...at(2.2, 0.8), 3.8 * k]], { base: c.skin, back: c.skin, belly: c.skin }, { fur: { n: 0.2, e: 0.2, s: 3 } });   // la cara, que todavía es la suya
  if (g > 0.1) { const [u, v] = at(3, 3.4 + g); voval(u, v, 2.9 * k, (0.7 + g * 1.9) * k, { base: '#38141c' }); }
  { const sway = [0.4, 0.1, -0.2, 0.2, 0.5]; for (let i = 0; i < 7; i++) { const u = -3.6 + i * 1.5, l = [6, 9, 11.5, 13, 12, 9.4, 6][i], [p, q] = at(u, 3.4 + g * 2.6 + (i > 1 && i < 6 ? 0.6 : 0), 0.6), [r, s] = [p + (sway[i % 5] - 0.6) * k, q + l * k * (1 - 0.1 * g)]; limb(p, q, r, s, 2.5 * k, 0.9 * k, i % 2 ? c.beard : c.beardLow, 0); } }   // la barba: hilos de piedra, como en el techo de una cueva
  flesh([[...at(0.2, 3 + g * 2.6), 1.5 * k], [...at(4.6, 2.8 + g * 2.6), 1.4 * k]], { base: c.beard }, { fur: { n: 0.3, e: 0.4, s: 2 } });
  if (g > 0.3) for (const [u, l] of [[1.8, 1.4], [3.6, 1.6]]) limb(...at(u, 1.9), ...at(u, 1.9 + l), 1.5 * k, 1.2 * k, c.tooth, 0);
  limb(...at(0.8, 2), ...at(5.4, 2.2), 1.8 * k, 1.2 * k, c.beard, 0);                                               // el bigote
  { const [u, v] = at(5.2, 0.4); voval(u, v, 2.3 * k, 2 * k, { base: c.nose }, { seam: true }); }
  { const [u, v] = at(2.4, -1.5); voval(u, v, 1.9 * k, 1.3 * k, { base: '#241a20' }); if (B.shut) limb(...at(1.2, -1.4), ...at(3.6, -1.3), 1.3 * k, 1.1 * k, c.stone, 0); else { const X = Math.round(u - 0.5), Y = Math.round(v - 0.6); R(X, Y, 2, 1, c.glow); px(X + 1, Y, '#ffe6f6'); } }   // el ojo, chiquito y encendido
  slab([at(-2.6, -4.4), at(2, -5.6), at(5.8, -3.4), at(5.6, -2), at(0.4, -2.2), at(-2.4, -2.6)], c.stone, { top: 0.35 });   // la visera de roca
}
head.snout = [2, 1.8, 2.4, 3.8, 3];

// { legs, pal } vienen de beasts.js, que es quien lo pone en su lista.
export const socavonDef = ({ legs, pal }) => ({
  W: 116, H: 76, hipX: -1.4, shX: 1.4, hipH: 15.4, shH: 30, r: [8, 9.4, 10.6, 10], bk: [0, 0.02, 0.04, 0.04], neck: [5.4, 2.6], neckR: 5, headR: 5.4, fur: ROCKY,
  legs: legs(-1.4, 1.4, { a: 7.4, b: 6.6, c: 2.6, w: 9, w2: 8, paw: 11, m: 11, dy: 1 }, { a: 12.6, b: 12.6, c: 2.6, w: 10, w2: 9, paw: 10, m: 12, dy: 0.6 }).map(L => ({ ...L, dx: L.near ? (L.front ? -3.4 : -3) : (L.front ? 6.4 : 4.2), draw: L.front ? arm : leg })),
  gaits: { walk: { duty: 0.7, offs: [0, 0.5, 0.5, 0], stride: 8, lift: 1.7, bob: 1.6 }, run: { duty: 0.52, offs: [0, 0.5, 0.5, 0], stride: 12, lift: 3.2, bob: 2.4 } },
  tail: { root: [-2, 0], n: 1, len: 0.4, w: [1, 1], rest: [2.2, 2.2], k: 12, grav: 10, col: (i, n, c) => c.back },
  pose: folkPoses([4, 21], { stand: { head: [4.6, 1] }, walk: { head: [5, 1.4] }, run: { head: [5.4, 1.4] }, sleep: { head: [4, 1.6] } }), head, under: shell, over, neckCol: { bellyAt: 0.8 },
  pal: skin => { const g = mix(skin, '#7f8088', 0.86), c = mix(skin, '#8a8078', 0.42); return pal(g, { back: shade(g, 0.86), belly: shade(g, 0.8), bellyAt: 0.45, stone: mix(skin, '#94949c', 0.88), dark: mix(skin, '#66666f', 0.9), plate: mix(skin, '#a6a19c', 0.84), core: mix(skin, '#54535c', 0.86), far: shade(g, 0.66), farStone: '#5f606b', farCore: '#40404a', limb: g, limb2: g, paw: g, farPaw: '#5f606b',
    claw: '#d8cdb4', farClaw: '#948b7c', skin: c, muzzle: c, nose: mix(skin, '#b0655c', 0.4), beard: '#cfc6b4', beardLow: '#a89e8e', moss: '#6f8f48', mossHi: '#8fae58', gem: '#b84a98', glow: '#f08ad4', crack: '#4a4650', fresh: '#b9aeb0', rag: '#6a4c3c', farRag: '#46332a', belt: '#4e3524', gold: '#d8a43c', goldHi: '#f6d67e', tooth: '#e8dcb4', rim: '#2c2a33' }); },
});
