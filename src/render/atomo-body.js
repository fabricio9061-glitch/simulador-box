// El cuerpo del atomosaurio: la lagartija que mutó (world/mutagen.js). Es ella misma en grande: anda en cuatro patas, con la cola más larga que el cuerpo, la
// cabeza en cuña, su color con sus manchas y su franja oscura del costado, y el macho con la garganta anaranjada y las pintas azules. Lo que le hizo el
// Mutágeno: las esquirlas del lomo, de la nuca a la cola, que se encienden de atrás para adelante cuando junta el aliento (B.glow, de 0 a 1), los
// cuernitos de la frente y la quijada pesada. Dibujo propio: ni parado en dos patas ni placas de hoja, nada de Godzilla.
// Las medidas son las de un animal común y se agrandan con el tamaño (SPECIES.scale). Los píxeles miden lo mismo que en todos los demás.
import { R, px, tri } from './rig-kit.js?v=664';
import { flesh, limb, voval } from './flesh.js?v=664';
import { mix, shade, rot } from './body.js?v=664';

const TAIL = { rest: [2.75, 2.8, 2.88, 2.95, 3.02, 3.1, 3.16, 3.2, 3.24], run: [3.0, 3.05, 3.1, 3.14, 3.14, 3.14, 3.1, 3.05, 3.0], up: [3.3, 3.32, 3.28, 3.2, 3.1, 3.0, 2.95, 2.9, 2.9], lie: [2.85, 2.95, 3.05, 3.14, 3.2, 3.3, 3.4, 3.5, 3.6] };
const K = P => (P.k ?? 1) ** 2;
// Las esquirlas: puntas de cristal de a dos o tres largos, más grandes sobre los hombros. [por dónde va (0 la nuca, 3 el anca, y de ahí por la cola), largo, inclinación]
const SHARDS = [[-0.35, 1.7, 0.5], [0.1, 3, 0.42], [0.55, 4.4, 0.36], [1, 3.4, 0.4], [1.4, 5.2, 0.3], [1.9, 3.8, 0.38], [2.35, 4.6, 0.36], [2.85, 3.2, 0.45], [3.6, 3.5, 0.5], [4.5, 2.4, 0.55], [5.4, 2.5, 0.6], [6.4, 1.8, 0.62], [7.5, 1.5, 0.66], [8.7, 1.1, 0.7]];
const LAST = 9;
function along(B, P, u) {                                                 // el punto del lomo, su radio y para dónde queda afuera
  let a, b, ra, rb, f;
  if (u < 0) { a = B.nb; b = B.spine[3]; ra = P.neckR; rb = P.r[3]; f = 1 + u; }
  else if (u < 3) { const i = Math.min(2, Math.floor(u)); a = B.spine[3 - i]; b = B.spine[2 - i]; ra = P.r[3 - i]; rb = P.r[2 - i]; f = u - i; }
  else { const T = B.tail, i = Math.min(T.length - 2, Math.floor(u - 3)), W = P.tail.w; a = [T[i].x, T[i].y]; b = [T[i + 1].x, T[i + 1].y]; ra = (W[Math.min(i, W.length - 1)] ?? 2) / 2; rb = (W[Math.min(i + 1, W.length - 1)] ?? 2) / 2; f = Math.min(1, u - 3 - i); }
  const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1; return [a[0] + dx * f, a[1] + dy * f, ra + (rb - ra) * f, dy / n, -dx / n, dx / n, dy / n];
}
function shards(B, P) {
  const k = K(P), c = P.col, g = B.glow ?? 0;
  for (const [u, len, lean] of [...SHARDS].reverse()) {
    let [x, y, r, nx, ny, tx, ty] = along(B, P, u); if (ny > 0) { nx = -nx; ny = -ny; }
    const at = 1 - Math.max(0, u) / LAST, on = Math.max(0, Math.min(1, (g * 1.15 - at * 0.85) * 5)), L = len * k * 0.8, w = Math.max(1, len * 0.3 * k), bx = x + nx * r * 0.7, by = y + ny * r * 0.7, h = L + r * 0.3, px1 = bx + (nx + tx * lean) * h, py1 = by + (ny + ty * lean) * h;
    const dark = mix(c.shard, c.hot, on), mid = mix(c.shardHi, c.hotHi, on), tip = mix(c.shardTip, '#fff4fd', on);
    tri(bx - tx * w, by - ty * w, bx + tx * w * 1.15, by + ty * w * 1.15, px1, py1, dark);                      // la cara en sombra
    tri(bx - tx * w, by - ty * w, bx + tx * w * 0.1, by + ty * w * 0.1, px1, py1, mid);                         // la cara con luz
    tri(bx + (px1 - bx) * 0.62 - tx * w * 0.36, by + (py1 - by) * 0.62 - ty * w * 0.36, bx + (px1 - bx) * 0.62 + tx * w * 0.36, by + (py1 - by) * 0.62 + ty * w * 0.36, px1, py1, tip);
  }
}
function over(B, P) {                                                     // sobre el cuerpo: la franja cortada del costado y, en el macho, las pintas azules
  const k = K(P), c = P.col, S = B.spine, g = B.glow ?? 0;
  for (let i = 0; i < 11; i++) {
    const u = 0.1 + i * 0.27, j = Math.min(2, Math.floor(u)), f = u - j, x = S[j][0] + (S[j + 1][0] - S[j][0]) * f, y = S[j][1] + (S[j + 1][1] - S[j][1]) * f, r = P.r[j] + (P.r[j + 1] - P.r[j]) * f;
    voval(x, y + r * 0.02 + (i % 3 - 1) * 0.25 * k, 0.8 * k, (0.42 + (i * 7 % 3) * 0.14) * k, c.band);
    if (i % 2) voval(x + 0.3 * k, y - r * 0.5, 0.55 * k, 0.32 * k, c.spot);
    if (P.sex === 'M' && i % 2 === 0 && i > 1) voval(x, y + r * 0.46, 0.36 * k, 0.3 * k, '#4a86b8');
  }
  if (g > 0.75) { const [x, y] = B.spine[3], q = (g - 0.75) * 4; for (const [u, v, s] of [[1.6, -0.4, 1.5], [3.4, -1.2, 1.2]]) voval(x + u * k, y + v * k, s * k * q, s * 0.7 * k * q, mix(c.base, c.hot, 0.55 * q)); }   // el aliento que le sube por la garganta
}
function head(B, P, x, y, a) {
  const k = K(P), c = P.col, g = Math.max(0, B.gape), hot = B.glow ?? 0, at = (u, v, h = 1) => { const [p, q] = rot(a * h, u * k, v * k); return [x + p, y + q]; };
  const skin = { base: c.base, back: c.back, belly: c.cheek, backAt: -0.35, bellyAt: 0.45 }, open = g * 0.62, jaw = (u, v) => { const [p, q] = rot(open, u, v); return at(p - 0.6, q + 0.9); };
  const cone = (pts, col, o = {}) => flesh(pts.map(([p, r]) => [p[0], p[1], r * k]), col, o);
  // la quijada: pesada, y se abre desde atrás
  cone([[jaw(-0.6, 0.9), 1.45], [jaw(2.6, 1), 1.25], [jaw(5.8, 0.7), 0.7]], { base: c.jaw, back: c.jaw, belly: shade(c.jaw, 0.86) });
  if (g > 0.12) {
    const in0 = mix('#5a2030', c.hotHi, hot > 0.7 ? 1 : 0); cone([[at(0.4, 0.9 + g * 0.5), 0.5 + g * 0.9], [at(3, 0.9 + g * 1), 0.4 + g * 0.9], [at(4.8, 0.8 + g * 1.3), 0.2 + g * 0.6]], { base: in0 }, { plain: true });
    if (hot <= 0.7) cone([[jaw(0.6, 0.1), 0.5], [jaw(3.8, 0), 0.4]], { base: '#b8606a' }, { plain: true });
    for (const u of [1.7, 2.9, 4.1, 5.2]) { const [p, q] = jaw(u, 0.2), [r, t] = jaw(u - 0.1, -0.75); limb(p, q, r, t, 0.55 * k, 0.25 * k, c.tooth, 0); }
  }
  cone([[at(-1.6, -0.5), 2.5], [at(0.6, -0.5), 2.45]], skin, { seam: true });                                      // el cráneo
  cone([[at(0.6, -0.2), 2.05], [at(3.4, 0.05), 1.45], [at(6, 0.25), 0.95]], skin);                                 // el hocico en cuña
  if (g > 0.12) for (const u of [1.9, 3, 4.1, 5.1, 6]) { const [p, q] = at(u, 0.95), [r, t] = at(u - 0.15, 1.95); limb(p, q, r, t, 0.6 * k, 0.25 * k, c.tooth, 0); }
  else { for (let i = 0; i <= 8; i++) { const [p, q] = at(0.6 + i * 0.7, 1.35 - i * 0.03); R(Math.round(p), Math.round(q), Math.max(1, Math.round(0.5 * k)), Math.max(1, Math.round(0.2 * k)), c.line); } for (const u of [2.6, 4.6]) { const [p, q] = at(u, 1.2), [r, t] = at(u, 2); limb(p, q, r, t, 0.45 * k, 0.2 * k, c.tooth, 0); } }   // los dientes que le asoman
  { const [p, q] = at(6.1, -0.35); voval(p, q, 0.34 * k, 0.28 * k, c.line); }                                      // la nariz
  { const [p, q] = at(-1.9, 0.5); voval(p, q, 0.6 * k, 0.75 * k, c.line); voval(p + 0.12 * k, q + 0.1 * k, 0.36 * k, 0.5 * k, c.band); }   // el oído, un hueco redondo
  for (const [u, v, s] of [[2.9, -1, 0.5], [4.2, -0.6, 0.4], [0.1, -2, 0.55], [-1.4, 1.5, 0.45], [1.6, 0.9, 0.35]]) { const [p, q] = at(u, v); voval(p, q, s * k, s * 0.7 * k, c.spot); }
  const [ex, ey] = at(1.1, -1.15), E = Math.max(1, Math.round(0.62 * k)); voval(ex, ey, 1.05 * k, 0.85 * k, c.band);
  if (B.shut) R(Math.round(ex - 0.8 * k), Math.round(ey), Math.max(2, Math.round(1.6 * k)), Math.max(1, Math.round(0.2 * k)), c.line);
  else { voval(ex, ey, 0.72 * k, 0.6 * k, hot > 0.4 ? c.hotHi : c.iris); R(Math.round(ex - 0.12 * k), Math.round(ey - 0.55 * k), Math.max(1, Math.round(0.25 * k)), Math.max(1, Math.round(1.1 * k)), '#1a1012'); px(Math.round(ex - 0.35 * k), Math.round(ey - 0.35 * k), '#fff6e0'); }
  for (const [u, v, l, w] of [[1.9, -1.8, 1.1, 0.7], [0.7, -2.4, 1.7, 0.85], [-0.6, -2.7, 2.2, 0.95], [-1.9, -2.6, 2, 0.9]]) { const [p, q] = at(u, v), [r, t] = at(u - l * 0.9, v - l * 0.75); limb(p, q, r, t, w * k, 0.25 * k, c.horn, 0); }   // la fila de cuernitos, para atrás
}
head.snout = [0.6, 0.4, 5.8, 3.4, 1.9];

const POSE = {                                                            // las posturas propias
  sun: { h: 0.4, f: 0.44, legs: 'fold', fx: [-1, 3], head: [4.4, 0.4], snout: 0.05, tail: TAIL.lie },                // al sol: aplastado
  charge: { h: 0.86, f: 0.98, dx: [-1.5, -2.4], head: [2.6, -1.4], snout: 0.35, tail: TAIL.up, fast: true },         // junta el aliento: se afirma en las patas, la cabeza baja
  blow: { h: 0.9, f: 1.14, dx: [0.4, 0.6], fx: [-1.5, 2], head: [5, -1.4], snout: 0.02, tail: TAIL.up, fast: true }, // lo larga
  sky: { h: 0.86, f: 1.4, dx: [0.8, -2], fx: [0, 1.2], head: [3.4, -4.2], snout: -0.7, tail: TAIL.rest, fast: true },   // para arriba
  roar: { h: 0.94, f: 1.26, dx: [0.6, -1], head: [3.8, -3.4], snout: -0.42, tail: TAIL.up, fast: true },
  writhe: { h: 0.6, f: 0.56, fx: [-1, 2], head: [3.6, 2.4], snout: 0.6, sag: -1.4, tail: TAIL.up, fast: true },      // retorciéndose
};
export const atomoDef = ({ legs, pal, poses, WALK, GALLOP }) => ({
  W: 92, H: 34, big: true, giant: true, hipX: -5, shX: 8, hipH: 8, shH: 8.4, r: [4.5, 5.3, 5.2, 4.3], bk: [0, 0.03, 0.03, 0], neck: [3.8, -1.6], neckR: 5.2, headR: 4.6, fur: { n: 0.2, e: 0, s: 3 },
  legs: legs(-5.4, 8, { a: 4.1, c: 1.7, w: 4, w2: 6, paw: 4, m: 12 }, { a: 4.2, c: 1.6, w: 3.6, w2: 6, paw: 4, m: 10 }).map(L => ({ ...L, fist: 0.52 })),
  gaits: { walk: WALK(4.8, 1.3), run: GALLOP(8, 2, 0.8) },
  tail: { root: [-2.6, -0.4], n: 9, len: 3.4, w: [8.4, 7.4, 6.3, 5.3, 4.3, 3.4, 2.6, 1.9, 1.2], rest: TAIL.rest, k: 8, grav: 16, damp: 0.84, col: (i, n, c) => (i % 3 === 2 ? c.ring : c.base) },
  pose: { ...poses(TAIL, { head: [4.2, -1], walkHead: [4.6, -0.4], alertHead: [3.6, -2.8], fleeHead: [5, -0.4], gy: 9, gf: 0.86, df: 0.72, sh: 0.42, sf: 0.4, sx: 6, sn: 0.06, lieHead: [4.4, 0.6] }), ...POSE },
  head, under: shards, over, neckCol: { bellyAt: 0.35 },
  pal: c => { const lt = mix(c, '#efe0b4', 0.55); return pal(c, { back: shade(c, 0.82), belly: lt, bellyAt: 0.52, near: c, limb: mix(c, '#4c3828', 0.1), limb2: mix(c, '#4c3828', 0.22), far: shade(c, 0.64), sock: mix(c, '#4c3828', 0.22), farSock: shade(c, 0.56), paw: shade(c, 0.7), farPaw: shade(c, 0.46),
    muzzle: '#e4d8ba', cheek: lt, jaw: lt, spot: shade(c, 0.66), band: shade(c, 0.5), ring: shade(c, 0.76), line: shade(c, 0.3), iris: '#f2b73c', tooth: '#efe6cc', horn: '#cdbb94',
    shard: '#4e3a58', shardHi: '#7c5c84', shardTip: '#b884b4', hot: '#c43ab0', hotHi: '#ff9ce8', rim: shade(c, 0.3) }); },
});
