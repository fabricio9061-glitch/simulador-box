// El cuerpo de Aracne: la araña de jardín que mutó (world/mutagen.js), del tamaño de una vaca. Ocho patas de verdad, cada una con su pie que pisa y se queda (body.js): se mueven
// de a cuatro, cruzadas, como en las arañas. Las rodillas pasan por arriba del cuerpo, que va colgado entre ellas. Lo que le hizo el Mutágeno: los colmillos le crecieron más que
// la cabeza, la cruz blanca del lomo se le quebró en astillas, le salieron espinas en la panza, y arriba lleva pegados los bultos de seda de lo último que cazó, con algún hueso
// que asoma. Dibujo propio.
import { R, px, tri } from './rig-kit.js?v=853';
import { flesh, limb, voval } from './flesh.js?v=853';
import { mix, shade, rot } from './body.js?v=853';

const K = P => (P.k ?? 1) ** 2;
const TAIL = { rest: [3.42, 3.5], run: [3.3, 3.36], up: [3.62, 3.7], lie: [3.3, 3.34], spin: [3.2, 2.86], low: [3.3, 3.3] };
const belly = (B, P) => { const k = K(P), T = B.tail[B.tail.length - 1], S = B.tail[0], a = Math.atan2(T.y - S.y, T.x - S.x); return { x: T.x + Math.cos(a) * 2.6 * k, y: Math.min(-5.2 * k, T.y + Math.sin(a) * 2.6 * k), a: a - Math.PI }; };
// La panza, con todo lo que lleva encima. Va detrás del cuerpo y delante de las patas del otro lado.
function under(B, P) {
  const k = K(P), c = P.col, { x, y, a } = belly(B, P), at = (u, v) => { const [p, q] = rot(a, u * k, v * k); return [x + p, y + q]; };
  for (const [u, l, s] of [[-6.4, 2.6, -0.5], [-4.2, 3.4, -0.25], [-1.2, 3.3, 0], [2, 2.6, 0.2]]) { const [p, q] = at(u, -5.2 + Math.abs(u) * 0.22), [m, n] = at(u + s * l, -5.6 - l + Math.abs(u) * 0.3); tri(p - 0.9 * k, q + 0.8 * k, p + 0.9 * k, q + 0.8 * k, m, n, c.spineLo); tri(p - 0.7 * k, q + 0.8 * k, p + 0.1 * k, q + 0.8 * k, m, n, c.spine); }   // las espinas
  flesh([[...at(4.4, 0.6), 3.2 * k], [...at(1, -0.2), 5.6 * k], [...at(-3, -0.3), 6.1 * k], [...at(-7, 0.6), 3.7 * k], [...at(-9.2, 1.5), 1.7 * k]], { base: c.gut, back: c.gutBack, belly: c.gutLow, backAt: -0.42, bellyAt: 0.5 }, { fur: { n: 0.5, e: 0.5, s: 1.7 }, u: 13 });
  // la cruz, quebrada en astillas
  for (const [u, v, w, h] of [[3.4, -2.6, 0.9, 0.6], [1.5, -3.2, 1.25, 0.72], [-0.8, -3.5, 1.5, 0.8], [-3.1, -3.4, 1.35, 0.72], [-5.2, -2.8, 1, 0.6], [-6.8, -2, 0.7, 0.45], [-0.6, -2, 0.75, 0.95], [-0.2, -0.5, 0.65, 0.8], [0.4, 0.8, 0.5, 0.6]]) { const [p, q] = at(u, v); voval(p, q, w * k, h * k, c.mark); }
  for (const [u, v] of [[2.7, 0.7], [-2.8, 0.2], [-5, 0], [-3.4, 1.9], [-1, 2.3], [-6.6, 1.2]]) { const [p, q] = at(u, v); voval(p, q, 1.1 * k, 0.55 * k, c.band); const [m, n] = at(u + 0.2, v - 0.6); voval(m, n, 0.8 * k, 0.28 * k, c.markLo); }   // los festones del costado
  // lo último que cazó, envuelto y pegado al lomo
  for (const [u, v, r, t] of [[-3.7, -6.4, 2.1, 0.35], [-0.6, -6.1, 1.5, -0.3]]) {
    const [p, q] = at(u, v); if (r > 2) { limb(p + 0.6 * k, q - 1.2 * k, p + 1.7 * k, q - 3 * k, 0.6 * k, 0.5 * k, c.bone, 0); voval(p + 1.8 * k, q - 3.2 * k, 0.62 * k, 0.48 * k, c.bone); }
    voval(p, q, r * 1.25 * k, r * 0.8 * k, { base: c.silk, back: c.silkHi, belly: c.silkLo }); for (const d of [-0.55, 0.05, 0.6]) limb(p + (d - 0.18) * r * k, q - r * 0.62 * k, p + (d + t) * r * k, q + r * 0.6 * k, 0.24 * k, 0.24 * k, c.silkLo, 0);
    for (const s of [-1, 1]) { const [m, n] = at(u + s * r * 1.6, v + 2.6); limb(p + s * r * k, q + 0.3 * k, m, n, 0.24 * k, 0.2 * k, c.silkHi, 0); }
  }
  { const [p, q] = at(-9.8, 1.9); voval(p, q, 0.8 * k, 0.55 * k, c.dark); limb(p, q, p - 1.1 * k, q + 0.4 * k, 0.5 * k, 0.3 * k, c.dark, 0); }                     // las hileras
}
function over(B, P) {                                                     // el escudo del lomo, con su surco
  const k = K(P), c = P.col, a = B.spine[1], b = B.spine[2], x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, r = P.r[2];
  if (!B.limp) for (const i of [1, 3]) { const L = B.legs?.[i]; if (L?.top) leg(P, L, P.legs[i], true, L.top[0], L.top[1]); }   // las de atrás de este lado pasan por delante de la panza
  voval(x - 0.2 * k, y - r * 0.55, 2.7 * k, 1 * k, c.shield); limb(x - 1.4 * k, y - r * 0.78, x + 0.6 * k, y - r * 0.6, 0.4 * k, 0.3 * k, c.dark, 0);
  for (const [u, v] of [[-2.6, -0.2], [-1, 0.2], [0.8, 0.15], [2.4, -0.1]]) voval(x + u * k, y + v * r, 0.5 * k, 0.42 * k, c.band);
}
function head(B, P, x, y, a) {
  const k = K(P), c = P.col, g = Math.max(0, B.gape), at = (u, v) => { const [p, q] = rot(a, u * k, v * k); return [x + p, y + q]; }, t = Math.round(Math.sin(B.br * 1.7) * 3) / 3;
  const palp = (n, dx) => { const [p, q] = at(1.2 + dx, 0.6), [m, s] = at(3.8 + dx, -0.4 + t * 0.4 * n), [u, v] = at(4.7 + dx, 2.6 + t * 0.5 * n); limb(p, q, m, s, 0.95 * k, 0.85 * k, n > 0 ? c.leg : c.legFar, 0); limb(m, s, u, v, 0.8 * k, 0.6 * k, n > 0 ? c.tip : c.tipFar, 0); };
  const fang = (dx, near) => {                                            // la quijada gruesa y peluda, y el colmillo, que al abrir gira para afuera
    const [p, q] = at(1.5 + dx, 0.2), [m, n] = at(2.2 + dx + g * 0.7, 3.5 - g * 0.3); flesh([[p, q, 1.45 * k], [m, n, 1.12 * k]], { base: near ? c.jaw : shade(c.jaw, 0.72) }, { fur: P.fur, u: 5, seam: near });
    const [u, v] = at(2.5 + dx + g * 2, 5 + g * 0.2), [s, w] = at(1.3 + dx + g * 3, 7.2 - g * 0.8); limb(m, n + 0.4 * k, u, v, 0.95 * k, 0.65 * k, near ? c.fang : c.fangFar, 0); limb(u, v, s, w, 0.62 * k, 0.22 * k, near ? c.fangTip : c.fangFar, 0);
    if (near && g > 0.3) voval(s, w + 0.5 * k, 0.3 * k, 0.4 * k, '#b8e86a');   // la gota de veneno
  };
  palp(-1, 0.4); fang(0.9, false);
  flesh([[...at(-2, 0.2), 2.6 * k], [...at(0.8, -0.2), 2.3 * k]], { base: c.base, back: c.back, belly: c.gutLow, backAt: -0.35, bellyAt: 0.6 }, { fur: P.fur, u: 21, seam: true });
  fang(0, true); palp(1, 0);
  for (const [u, v, r] of [[2.1, -0.9, 0.86], [1.1, -1.7, 0.6], [2.7, 0, 0.5], [0.1, -2.1, 0.45], [-0.8, -1.7, 0.4]]) {   // los ojos: dos grandes de frente y los chicos alrededor
    const [p, q] = at(u, v); voval(p, q, (r + 0.32) * k, (r + 0.26) * k, c.dark); voval(p, q, r * k, r * k, c.eye); if (r > 0.55) R(Math.round(p + 0.1 * k), Math.round(q - 0.45 * r * k), Math.max(1, Math.round(0.34 * k)), Math.max(1, Math.round(0.34 * k)), '#fff2c8');
  }
}
head.snout = [0.8, 0.6, 3, 2, 1.4];
// La pata: el fémur sube hasta la rodilla, por arriba del cuerpo; de ahí baja la caña y termina en una uña. Con anillos claros y pelos duros.
function bent(x0, y0, x1, y1, a, b) { let dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 0.01; if (d > a + b - 0.05) { const s = d / (a + b - 0.05); a *= s; b *= s; } if (d < Math.abs(a - b) + 0.05) d = Math.abs(a - b) + 0.05; const ang = Math.atan2(dy, dx), t = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d)))), A = [ang - t, ang + t].map(v => [x0 + Math.cos(v) * a, y0 + Math.sin(v) * a]); return A[0][1] < A[1][1] ? A[0] : A[1]; }   // la rodilla, siempre para arriba
function shank(P, J, near, x0, y0, x1, y1) {
  const k = K(P), c = P.col, len = J.long * k, [kx, ky] = bent(x0, y0, x1, y1, len * 0.47, len * 0.62), C = near ? c.leg : c.legFar, D = near ? c.tip : c.tipFar, b = near ? c.ring : c.ringFar, mx = kx + (x1 - kx) * 0.6, my = ky + (y1 - ky) * 0.6, dx = x1 >= kx ? 1 : -1;
  const at = (ax, ay, bx, by, u) => [ax + (bx - ax) * u, ay + (by - ay) * u];
  flesh([[x0, y0, 1 * k], [...at(x0, y0, kx, ky, 0.5), 1.15 * k], [kx, ky, 0.75 * k]], { base: C, back: near ? c.legHi : C, belly: shade(C, 0.84), backAt: -0.3 }, { bias: near ? 0 : -0.4, seam: near });
  { const [p, q] = at(x0, y0, kx, ky, 0.62), [m, n] = at(x0, y0, kx, ky, 0.76); limb(p, q, m, n, 1.9 * k, 1.75 * k, b, 0); }
  limb(kx, ky, mx, my, 1.35 * k, 1 * k, C, near ? 0 : -1); { const [p, q] = at(kx, ky, mx, my, 0.4), [m, n] = at(kx, ky, mx, my, 0.62); limb(p, q, m, n, 1.3 * k, 1.15 * k, b, near ? 0 : -1); }
  limb(mx, my, x1, y1, 0.95 * k, 0.5 * k, D, 0); limb(x1, y1 - 0.4 * k, x1 + 0.9 * dx * k, y1 - 0.05 * k, 0.5 * k, 0.3 * k, near ? c.claw : c.tipFar, 0);
  voval(kx, ky, 0.85 * k, 0.8 * k, near ? c.legHi : C);
  if (near) for (const [ax, ay, bx, by, u, s] of [[x0, y0, kx, ky, 0.3, 1], [x0, y0, kx, ky, 0.5, 1], [x0, y0, kx, ky, 0.85, 1], [kx, ky, mx, my, 0.2, 1], [kx, ky, mx, my, 0.5, -1], [kx, ky, mx, my, 0.75, 1]]) {   // los pelos duros
    const [p, q] = at(ax, ay, bx, by, u), d = Math.hypot(bx - ax, by - ay) || 1, nx = (by - ay) / d, ny = -(bx - ax) / d, f = (ny > 0 ? -1 : 1) * s * 1.5 * k; limb(p, q, p + nx * f, q + ny * f, 0.3 * k, 0.2 * k, c.hair, 0);
  }
}
const leg = (P, L, J, near, hx, hy, kx, ky, ex, ey, fx, fy) => shank(P, J, near, hx, hy, L.fx, L.fy - (near ? 0.3 : 2.6) * K(P));   // el pie va donde pisó, sin pasar por el tobillo de los demás animales
// Muerta: a una araña se le doblan las patas para adentro, porque las estira con la presión de la sangre.
function fallen(B, P, near) {
  const k = K(P), c = P.col, C = near ? c.leg : c.legFar, D = near ? c.tip : c.tipFar, b = near ? c.ring : c.ringFar, mid = (P.hipX + P.shX) / 2, y0 = near ? -5.4 * k : -6.6 * k;
  for (const [u, up, out] of near ? [[-1.7, 6.5, 8.5], [-0.7, 11, 4.4], [0.7, 11.4, 3.4], [1.7, 7.4, 8]] : [[-1.1, 11.5, 7.4], [0, 14, 0.6], [1.2, 12, 6.6]]) {
    const s = u < 0 ? -1 : 1, x0 = mid + u * 2.1 * k, kx = x0 + s * out * k, ky = y0 - up * k * 0.72, x1 = mid + u * 0.9 * k - s * 0.6 * k, y1 = ky + (near ? 2.6 : 1.4) * k, mx = (kx + x1) / 2, my = Math.min(ky, y1) - 1.1 * k;   // sube, y la punta se cierra para el medio
    flesh([[x0, y0, 0.9 * k], [(x0 + kx) / 2, (y0 + ky) / 2, 0.85 * k], [kx, ky, 0.6 * k]], { base: C, back: near ? c.legHi : C, belly: shade(C, 0.84) }, { seam: near }); limb(x0 + (kx - x0) * 0.6, y0 + (ky - y0) * 0.6, x0 + (kx - x0) * 0.76, y0 + (ky - y0) * 0.76, 1.45 * k, 1.35 * k, b, 0);
    limb(kx, ky, mx, my, 1 * k, 0.8 * k, C, 0); limb(mx, my, x1, y1, 0.75 * k, 0.45 * k, D, 0);
  }
}

// ---- las posturas ----
const up = (o = {}) => ({ h: 1, f: 1, head: [2.6, 0.6], snout: 0.1, tail: TAIL.rest, ...o });
const POSE = {
  stand: up(), walk: up({ h: 1.02, f: 1.02 }), run: up({ h: 0.9, f: 0.92, head: [3, 0.6], tail: TAIL.run, fast: true }), stalk: up({ h: 0.74, f: 0.72, tail: TAIL.run }), alert: up({ h: 0.98, f: 1.16, head: [2.4, -0.2], snout: -0.2 }),
  drink: up({ h: 1, f: 0.7, head: [2.8, 2.4], snout: 0.4 }), eat: up({ h: 1, f: 0.68, head: [2.8, 2], snout: 0.35, tail: TAIL.up }), bite: up({ h: 1, f: 0.86, dx: [0, 1.4], head: [3.2, 1.2], snout: 0.05, tail: TAIL.up, fast: true }),
  wait: up({ h: 0.66, f: 0.64, head: [2.6, 0.8], tail: TAIL.lie }), lie: { h: 0.6, f: 0.58, head: [2.6, 0.8], snout: 0.1, tail: TAIL.lie }, sleep: { h: 0.56, f: 0.52, head: [2.4, 1], snout: 0.2, tail: TAIL.lie },
  roar: up({ h: 0.78, f: 1.42, head: [2.2, -1], snout: -0.5, tail: TAIL.low, fast: true }), spin: up({ h: 1.05, f: 0.95, tail: TAIL.spin, tailK: 14 }), wrap: up({ h: 1.04, f: 0.86, head: [2.9, 1.2], snout: 0.2, tail: TAIL.spin }),
  writhe: up({ h: 0.7, f: 0.7, head: [2.4, 1.4], snout: 0.5, tail: TAIL.up, fast: true }), swim: { h: 0.9, f: 0.95, legs: null, head: [2.6, 0], snout: 0, tail: TAIL.run },
};
Object.assign(POSE, { low: POSE.wait, flee: POSE.run, graze: POSE.eat, root: POSE.eat, dig: POSE.eat, browse: POSE.stand, reach: POSE.alert, rear: POSE.roar, listen: POSE.alert, lick: POSE.stand, rub: POSE.stand, crow: POSE.roar, proud: POSE.alert, butt: POSE.bite, sink: POSE.swim, held: { ...POSE.stand, legs: 'hang' } });
const LEGS = [[-21, false, 0.2, 29], [-10.5, false, 2, 23], [11.5, true, -2.2, 23], [23, true, -0.6, 29]];   // dónde pisa, de qué punta del cuerpo sale, cuánto se corre, cuánto mide: la primera es la más larga
const OFFS = [0, 0.5, 0.56, 0.06, 0.12, 0.62, 0.68, 0.18];                 // de a cuatro, cruzadas
export const aracneDef = ({ pal, poses }) => ({
  W: 100, H: 52, big: true, giant: true, curl: fallen, hipX: -0.6, shX: 3, hipH: 9, shH: 9, r: [2.6, 3.4, 3.4, 2.6], bk: [0, 0.05, 0.05, 0], neck: [0.2, 0.2], neckR: 2.2, headR: 2.4, fur: { n: 0.4, e: 0.35, s: 1.6 },
  legs: LEGS.flatMap(([x, front, dx, long]) => [false, true].map(near => ({ x: x + (near ? -0.8 : 1.4), front, near, dx: dx + (near ? 0 : 0.8), dy: near ? 0.9 : -0.7, a: 7, b: 7, c: 0.5, w: 2, w2: 1, paw: 1, m: 3, long: long * (near ? 1 : 0.94), draw: leg }))),
  gaits: { walk: { duty: 0.64, offs: OFFS, stride: 7, lift: 2.4, bob: 0.3 }, run: { duty: 0.5, offs: OFFS, stride: 10, lift: 3, bob: 0.6, beats: 2 } },
  tail: { root: [-1.2, -0.4], n: 2, len: 1.5, w: [2.4, 2.4, 2.2], rest: TAIL.rest, k: 11, grav: 6, damp: 0.72, col: (i, n, c) => c.dark },
  pose: { ...poses(TAIL), ...POSE }, head, under, over,
  pal: c => { const d = mix(c, '#2a1a1c', 0.42); return pal(c, { back: shade(d, 0.86), belly: shade(d, 0.8), base: d, near: d, far: shade(d, 0.6), limb: d, limb2: d, sock: d, farSock: shade(d, 0.6), paw: '#2c1c1c', farPaw: '#1e1416', muzzle: mix(c, '#e8d2b0', 0.4),
    gut: mix(c, '#5a2c24', 0.25), gutBack: shade(c, 1.08), gutLow: mix(c, '#241618', 0.55), shield: mix(c, '#d8b890', 0.28), mark: '#f4ead2', markLo: mix(c, '#e8d2ac', 0.5), band: mix(c, '#1c1014', 0.66), dark: '#20141a', leg: mix(c, '#2a1a1c', 0.08), legHi: mix(c, '#c89868', 0.25), legFar: mix(c, '#1c1218', 0.66),
    ring: mix(c, '#f0d8a8', 0.62), ringFar: mix(c, '#4a3a34', 0.6), tip: mix(c, '#1c1014', 0.7), tipFar: '#20161a', claw: '#d8c8a8', hair: mix(c, '#1c1014', 0.75), jaw: mix(c, '#1c1014', 0.5), fang: '#2a1216', fangTip: '#8a2c30', fangFar: '#1c0e12', eye: '#ffb02e',
    spine: '#d8c49a', spineLo: '#8a7654', silk: '#d4d8e2', silkHi: '#f6f8fc', silkLo: '#9aa2b4', bone: '#eee4c8', rim: shade(d, 0.42) }); },
});
