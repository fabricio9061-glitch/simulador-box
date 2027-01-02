// El cuerpo del atomosaurio: la lagartija que mutó (world/mutagen.js). Se para y anda en dos patas, y nada estirado, como pidió el dueño el 29 dic («como godzilla»): es solo la
// postura; el dibujo es propio. Sigue siendo la lagartija: la cola más larga que el cuerpo, la cabeza en cuña, su color con sus manchas y su franja oscura del costado, y el macho
// con la garganta anaranjada y las pintas azules. Lo que le hizo el Mutágeno: las esquirlas del lomo, de la nuca a la cola, que se encienden de atrás para adelante cuando junta el
// aliento (B.glow, de 0 a 1), los cuernitos de la frente y la quijada pesada. Nada de placas de hoja.
// Las medidas son las de un animal común y se agrandan con el tamaño (SPECIES.scale). Los píxeles miden lo mismo que en todos los demás.
import { R, px, tri } from './rig-kit.js?v=939';
import { flesh, limb, voval } from './flesh.js?v=939';
import { mix, shade, rot } from './body.js?v=939';

const TAIL = { rest: [2.45, 2.5, 2.62, 2.8, 2.98, 3.12, 3.2, 3.26, 3.3], run: [2.95, 3.0, 3.06, 3.1, 3.12, 3.12, 3.1, 3.05, 3.0], up: [2.8, 2.85, 2.92, 3.0, 3.05, 3.08, 3.1, 3.05, 3.0], swim: [3.3, 3.34, 3.3, 3.24, 3.2, 3.14, 3.14, 3.14, 3.14], lie: [2.85, 2.95, 3.05, 3.14, 3.2, 3.3, 3.4, 3.5, 3.6] };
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

// ---- las patas y los brazos ----
// La pata de atrás lo lleva entero: el muslo enorme, el talón levantado del suelo y el pie largo, con tres garras. El brazo es corto, con garras de lagartija.
function leg(P, L, J, near, hx, hy, kx, ky, ex, ey, fx, fy) {
  const k = K(P), c = P.col, b = near ? 0 : -0.5, up = L.air || L.lift > 0.2, a = up ? Math.min(0.6, L.lift / k * 0.3) : 0, ca = Math.cos(a), sa = Math.sin(a), t = near ? c.base : c.far, s = near ? c.limb2 : c.farSock, foot = near ? c.paw : c.farPaw, Y = fy - 1.05 * k;
  const toe = (u, v = 0) => [fx + (u * ca - v * sa) * k, Y + (u * sa * 0.7 + v * ca) * k];
  for (const [u, v] of [[4.3, 0.2], [3.5, 0.45], [2.6, 0.6]]) { const [x, y] = toe(u, v), [q, r] = toe(u + 1.5, v + 0.42); limb(x, y, q, r, 0.95 * k, 0.3 * k, near ? c.claw : c.farClaw, 0); }
  flesh([[...toe(-0.9, -0.3), 1.25 * k], [...toe(1.6, 0), 1.2 * k], [...toe(4, 0.25), 0.8 * k]], { base: foot }, { bias: b, seam: near });
  flesh([[kx, ky, 2.35 * k], [(kx + ex) / 2 - 0.3 * k, (ky + ey) / 2, 2.05 * k], [ex, ey, 1.5 * k], [...toe(-0.4, -0.5), 1.35 * k]], { base: s, back: s, belly: shade(s, 0.9) }, { bias: b, fur: P.fur, u: 12, seam: near });
  flesh([[hx, hy, 4.3 * k], [hx + (kx - hx) * 0.55, hy + (ky - hy) * 0.55, 3.7 * k], [kx, ky, 2.5 * k]], { base: t, back: near ? c.base : t, belly: shade(t, 0.9) }, { bias: b, fur: P.fur, u: 3, seam: near });
  if (near) for (const [u, v, r] of [[0.15, -1.5, 0.8], [0.4, 0.6, 0.65], [0.62, -0.7, 0.5]]) voval(hx + (kx - hx) * u + v * k, hy + (ky - hy) * u, r * 1.3 * k, r * 0.8 * k, c.spot);
}
function arm(P, L, J, near, hx, hy, kx, ky, ex, ey, fx, fy) {
  const k = K(P), c = P.col, b = near ? 0 : -0.5, u = near ? c.limb : c.far, s = near ? c.limb2 : c.farSock, a = Math.atan2(fy - ky, fx - kx), dx = Math.cos(a), dy = Math.sin(a);
  for (const v of [-0.75, 0, 0.75]) limb(fx - dy * v * k, fy + dx * v * k, fx + (dx * 1.7 - dy * v * 1.5) * k, fy + (dy * 1.7 + dx * v * 1.5 + 0.35) * k, 0.7 * k, 0.28 * k, near ? c.claw : c.farClaw, 0);
  flesh([[hx, hy, 1.9 * k], [kx, ky, 1.35 * k]], { base: u, back: u, belly: shade(u, 0.9) }, { bias: b, fur: P.fur, u: 7, seam: near });
  flesh([[kx, ky, 1.35 * k], [ex, ey, 1.05 * k], [fx, fy, 1.15 * k]], { base: s, back: s, belly: shade(s, 0.9) }, { bias: b, fur: P.fur, u: 19, seam: near });
}

// ---- las posturas ---- Siempre en dos patas (lo pidió el dueño el 29 dic): el cuerpo inclinado para adelante y la cola pesada, apoyada atrás, que lo equilibra. Para comer y beber
// baja el pecho sin apoyar las manos. Echado, la panza en el suelo. En el agua va estirado: ver swim.
const up = (o = {}) => ({ h: 1, f: 1, legs: 'rear', hand: [3.4, 3], head: [2.4, -2], snout: 0.12, tail: TAIL.rest, ...o });
const FLAT = { legs: 'fold', dx: [-2.5, 6], tail: TAIL.lie };
const POSE = {
  stand: up(),
  walk: up({ h: 0.97, f: 0.95, dx: [-0.2, 1.4], head: [3, -1.4], hand: [3.2, 3.2] }),
  run: up({ h: 0.88, f: 0.76, dx: [-1.6, 4.6], head: [4, -0.6], snout: 0.05, tail: TAIL.run, fast: true }),
  stalk: up({ h: 0.8, f: 0.66, dx: [-1.6, 4.8], head: [4, -0.2], snout: 0.12, tail: TAIL.up }),
  alert: up({ h: 1.01, f: 1.03, dx: [0, -0.6], head: [1.8, -2.8], snout: -0.05 }),
  drink: up({ h: 0.74, f: 0.36, dx: [-3, 6.4], fx: [0.6, 0], head: [4, 14], snout: 0.75, ground: true, hand: [2, 3.4], tail: TAIL.up }),
  eat: up({ h: 0.76, f: 0.4, dx: [-3, 6], fx: [0.6, 0], head: [4.2, 14], snout: 0.7, ground: true, hand: [3.8, 4.4], tail: TAIL.up }),
  bite: up({ h: 0.86, f: 0.6, dx: [-2, 5.4], head: [4.4, 0.4], snout: 0.25, tail: TAIL.up, fast: true }),
  lie: { h: 0.42, f: 0.23, fx: [3, 5.5], head: [4.2, 0.4], snout: 0.05, ...FLAT },
  sleep: { h: 0.4, f: 0.2, fx: [3, 6], head: [4.6, 20], snout: 0.06, ground: true, ...FLAT },
  sun: { h: 0.4, f: 0.24, fx: [2, 6], head: [4, -1.4], snout: -0.12, ...FLAT },                                       // al sol: aplastado, con la cabeza levantada
  charge: up({ h: 0.9, f: 0.92, dx: [-1, 1.6], fx: [-0.6, 0], head: [2.4, -0.8], snout: 0.4, hand: [2.4, 3.2], tail: TAIL.up, fast: true }),   // junta el aliento: se encorva y se afirma en las patas
  blow: up({ h: 0.94, f: 0.95, dx: [-1.2, 2.4], fx: [-0.6, 0], head: [4, -1.4], snout: 0.1, hand: [2.6, 3.4], tail: TAIL.up, fast: true }),   // lo larga
  sky: up({ h: 0.98, f: 1.05, dx: [0.6, -1.8], head: [1.4, -3.6], snout: -0.8, hand: [3.4, 1.6], fast: true }),        // para arriba
  roar: up({ h: 1, f: 1.04, dx: [0.4, -1.2], head: [2, -3], snout: -0.4, hand: [3.8, 1.8], fast: true }),
  writhe: up({ h: 0.6, f: 0.42, dx: [-1.6, 5], fx: [1, 0], head: [3, 1.8], snout: 0.7, sag: -1, hand: [1.6, 5], tail: TAIL.up, fast: true }),   // retorciéndose, con las manos en el suelo
  // Nadando como la iguana marina y el cocodrilo: patas y brazos pegados al cuerpo y todo el impulso en la cola. Afuera quedan la cabeza, el lomo y las esquirlas.
  swim: { h: 0.63, f: 0.36, dx: [-4.5, 5], legs: 'tuck', head: [4.6, -2.6], snout: 0.02, tail: TAIL.swim },
};
Object.assign(POSE, { flee: POSE.run, graze: POSE.eat, root: POSE.eat, dig: POSE.eat, browse: POSE.stand, reach: POSE.alert, rear: POSE.alert, listen: POSE.alert, lick: POSE.stand, rub: POSE.stand, crow: POSE.roar, proud: POSE.alert, butt: POSE.bite, low: POSE.lie,
  sink: { ...POSE.stalk, h: 0.7 }, held: { ...POSE.stand, legs: 'hang' } });
export const atomoDef = ({ legs, pal, poses }) => ({
  W: 96, H: 42, big: true, giant: true, fallX: [-5, 7.5], hipX: -2.2, shX: 3.2, hipH: 11.2, shH: 20.2, r: [5.3, 5.7, 5, 3.9], bk: [0, 0.02, 0.02, 0], neck: [1.5, -2.4], neckR: 6.2, headR: 4.6, fur: { n: 0.2, e: 0, s: 3 },
  legs: legs(-2.2, 3.2, { a: 5.6, b: 5, c: 2.6, w: 4, w2: 6, paw: 4, m: 12, dy: 0.6 }, { a: 3, b: 2.7, c: 0.8, w: 3, w2: 4, paw: 3, m: 7, dy: 1.6 }).map(L => ({ ...L, dx: L.near ? (L.front ? 0.6 : -0.3) : (L.front ? 2 : 1.6), draw: L.front ? arm : leg })),
  gaits: { walk: { duty: 0.64, offs: [0, 0.5, 0.5, 0], stride: 8.4, lift: 2.4, bob: 0.7 }, run: { duty: 0.46, offs: [0, 0.5, 0.5, 0], stride: 11, lift: 3.6, bob: 1.2 } },
  tail: { root: [-2.6, 1], n: 9, len: 3.5, w: [9.6, 8.8, 7.6, 6.4, 5.1, 4, 3, 2.1, 1.3], rest: TAIL.rest, k: 8, grav: 16, damp: 0.84, wave: 0.32, col: (i, n, c) => (i % 3 === 2 ? c.ring : c.base) },
  pose: { ...poses(TAIL), ...POSE },
  head, under: shards, over, neckCol: { bellyAt: 0.35 },
  pal: c => { const lt = mix(c, '#efe0b4', 0.55); return pal(c, { back: shade(c, 0.82), belly: lt, bellyAt: 0.52, near: c, limb: mix(c, '#4c3828', 0.1), limb2: mix(c, '#4c3828', 0.22), far: shade(c, 0.64), sock: mix(c, '#4c3828', 0.22), farSock: shade(c, 0.56), paw: shade(c, 0.7), farPaw: shade(c, 0.46),
    muzzle: '#e4d8ba', cheek: lt, jaw: lt, spot: shade(c, 0.66), band: shade(c, 0.5), ring: shade(c, 0.76), line: shade(c, 0.3), iris: '#f2b73c', tooth: '#efe6cc', horn: '#cdbb94', claw: '#e4d8ba', farClaw: '#9a8f78',
    shard: '#4e3a58', shardHi: '#7c5c84', shardTip: '#b884b4', hot: '#c43ab0', hotHi: '#ff9ce8', rim: shade(c, 0.3) }); },
});
