// El cuerpo de Sobek: el cocodrilo que mutó (world/mutagen.js). Bajo y larguísimo, como el de verdad: camina levantando la panza (los cocodrilos lo hacen: «high walk») o se
// arrastra, y nada solo con la cola. Lo que le hizo el Mutágeno: el hocico el doble de largo, con los dientes cruzados por afuera y dos colmillos que no le entran en la boca;
// las placas del lomo hechas espolones de hueso, en dos hileras que se juntan en la cola; y el pantano que le creció encima, musgo, juncos y totoras. Hundido, eso es lo único
// que se le ve, con los ojos: parece una isla. Dibujo propio.
// Las medidas son las de un animal común y se agrandan con el tamaño (SPECIES.scale). Los píxeles miden lo mismo que en todos los demás.
import { R, px, tri } from './rig-kit.js?v=674';
import { flesh, limb, voval } from './flesh.js?v=674';
import { mix, shade, rot } from './body.js?v=674';

const TAIL = { rest: [2.9, 2.84, 2.86, 2.95, 3.05, 3.12, 3.14, 3.18, 3.24], run: [3.0, 3.05, 3.14, 3.2, 3.2, 3.14, 3.1, 3.05, 3.0], up: [3.05, 3.12, 3.25, 3.36, 3.42, 3.4, 3.34, 3.26, 3.2], swim: [3.14, 3.14, 3.12, 3.1, 3.1, 3.12, 3.14, 3.14, 3.14], lie: [2.95, 3.02, 3.1, 3.14, 3.16, 3.2, 3.24, 3.24, 3.24] };
const K = P => (P.k ?? 1) ** 2;
function along(B, P, u) {                                                 // el punto del lomo (0 la nuca, 3 el anca, y de ahí por la cola), su radio y para dónde queda afuera
  let a, b, ra, rb, f;
  if (u < 3) { const i = Math.max(0, Math.min(2, Math.floor(u))); a = B.spine[3 - i]; b = B.spine[2 - i]; ra = P.r[3 - i]; rb = P.r[2 - i]; f = u - i; }
  else { const T = B.tail, i = Math.min(T.length - 2, Math.floor(u - 3)), W = P.tail.w; a = [T[i].x, T[i].y]; b = [T[i + 1].x, T[i + 1].y]; ra = (W[Math.min(i, W.length - 1)] ?? 2) / 2; rb = (W[Math.min(i + 1, W.length - 1)] ?? 2) / 2; f = Math.min(1, u - 3 - i); }
  const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1; let nx = dy / n, ny = -dx / n; if (ny > 0) { nx = -nx; ny = -ny; } return [a[0] + dx * f, a[1] + dy * f, ra + (rb - ra) * f, nx, ny, dx / n, dy / n];
}
// Los espolones: anchos y cortos, inclinados para atrás. far: la otra hilera, que asoma detrás.
function spurs(B, P, far) {
  const k = K(P), c = P.col;
  for (let i = 23; i >= 0; i--) {
    const u = -0.1 + i * 0.5 + (far ? 0.25 : 0); if (u > 11.4) continue; const [x, y, r, nx, ny, tx, ty] = along(B, P, u), s = u < 3 ? 1.5 + Math.sin(u * 1.1 + 0.3) * 0.9 : Math.max(0.7, 2.3 - (u - 3) * 0.16), L = s * k * (far ? 0.85 : 1), w = s * 0.62 * k;
    const bx = x + nx * r * 0.82, by = y + ny * r * 0.82, qx = bx + (nx + tx * 0.55) * L, qy = by + (ny + ty * 0.55) * L;
    tri(bx - tx * w, by - ty * w, bx + tx * w, by + ty * w, qx, qy, far ? c.boneFar : c.boneLo);
    if (!far) { tri(bx - tx * w, by - ty * w, bx + tx * w * 0.05, by + ty * w * 0.05, qx, qy, c.bone); R(Math.round(qx - 0.2 * k), Math.round(qy), Math.max(1, Math.round(0.3 * k)), Math.max(1, Math.round(0.35 * k)), c.boneHi); }
  }
}
// Los juncos y las totoras que le crecieron en el lomo. Se hamacan con lo que se mueve.
const REEDS = [[0.35, 6.2, -0.1, 1], [0.62, 4.4, 0.24, 0], [0.9, 7.4, 0.06, 1], [1.15, 5.2, -0.28, 0], [1.5, 3.6, 0.3, 0], [2.0, 5.8, 0.12, 1], [2.25, 4.6, -0.2, 0], [2.7, 3.2, 0.2, 0], [3.6, 2.6, 0.3, 0]];
function under(B, P) {
  const k = K(P), c = P.col, sway = Math.round(Math.sin(B.br * 0.8) * 3) / 3 * 0.09 - Math.max(-0.4, Math.min(0.4, (B.swish ?? 0) * 0.2)); spurs(B, P, true);
  REEDS.forEach(([u, len, lean, top], i) => {
    const [x, y, r, nx, ny, tx] = along(B, P, u), bx = x + nx * r * 0.7, by = y + ny * r * 0.7, a = -Math.PI / 2 + lean * (tx < 0 ? -1 : 1) + sway * (1 + i % 3 * 0.4), h = (len + r * 0.02) * k + r * 0.3, mx = bx + Math.cos(a) * h * 0.55, my = by + Math.sin(a) * h * 0.55, qx = mx + Math.cos(a + lean * 0.6) * h * 0.45, qy = my + Math.sin(a + lean * 0.6) * h * 0.45;
    limb(bx, by, mx, my, 0.5 * k, 0.42 * k, i % 2 ? c.reedLo : c.reed, 0); limb(mx, my, qx, qy, 0.42 * k, 0.24 * k, i % 2 ? c.reed : c.reedHi, 0);
    if (top) limb(mx + (qx - mx) * 0.35, my + (qy - my) * 0.35, mx + (qx - mx) * 0.86, my + (qy - my) * 0.86, 0.95 * k, 0.9 * k, c.cat, 0);   // la totora
    else limb(mx, my, mx + Math.cos(a + (i % 2 ? 0.75 : -0.75)) * h * 0.34, my + Math.sin(a + (i % 2 ? 0.75 : -0.75)) * h * 0.3, 0.4 * k, 0.2 * k, c.reedHi, 0);   // una hoja que se dobla
  });
}
function over(B, P) {                                                     // las filas de escamas del costado, el musgo y los espolones de este lado
  const k = K(P), c = P.col;
  for (let i = 0; i < 26; i++) {
    const u = 0.08 + i * 0.36, [x, y, r, nx, ny] = along(B, P, u); if (u > 9) break;
    for (const [v, s] of [[0.5, 0.62], [0.12, 0.72], [-0.24, 0.6]]) { if (u > 5 && v < 0) continue; const j = (i * 5 + Math.round(v * 9)) % 4; voval(x + nx * r * v + (j - 1.5) * 0.14 * k, y + ny * r * v, s * 0.72 * k, s * 0.5 * k, j ? c.scale : c.band); }
  }
  for (const [u, v, s] of [[0.3, 0.72, 1.5], [0.85, 0.66, 1.9], [1.45, 0.76, 1.3], [2.1, 0.68, 1.8], [2.6, 0.74, 1.2], [3.5, 0.6, 1.1], [4.6, 0.6, 0.8]]) { const [x, y, r, nx, ny] = along(B, P, u); voval(x + nx * r * v, y + ny * r * v, s * k, s * 0.5 * k, c.moss); voval(x + nx * r * v - 0.3 * k, y + ny * r * v - 0.18 * k, s * 0.55 * k, s * 0.24 * k, c.mossHi); }
  spurs(B, P, false);
}
function head(B, P, x, y, a) {
  const k = K(P), c = P.col, g = Math.max(0, B.gape), at = (u, v) => { const [p, q] = rot(a, u * k, v * k); return [x + p, y + q]; }, lift = g * 0.42, up = (u, v) => { const [p, q] = rot(-lift, (u + 0.5) * k, v * k), [r, s] = rot(a, p - 0.5 * k, q); return [x + r, y + s]; };   // el cocodrilo abre la boca levantando la cabeza entera
  const drop = g * 0.3, jaw = (u, v) => { const [p, q] = rot(drop, (u + 0.5) * k, v * k), [r, s] = rot(a, p - 0.5 * k, q); return [x + r, y + s]; };
  const skin = { base: c.base, back: c.back, belly: c.cheek, backAt: -0.35, bellyAt: 0.5 }, cone = (pts, col, o = {}) => flesh(pts.map(([p, r]) => [p[0], p[1], r * k]), col, o), tooth = (f, u, v, l, w, col = c.tooth) => { const [p, q] = f(u, v), [r, t] = f(u + 0.12, v + l); limb(p, q, r, t, w * k, 0.2 * k, col, 0); };
  if (g > 0.12) cone([[at(-0.8, 0.9), 1], [at(1.6, 0.9), 0.7 + g * 0.5]], { base: '#6a2a30' }, { plain: true });                    // la garganta
  for (const u of [3.4, 5.4, 7.6, 9.6]) tooth(jaw, u, 0.7, -1.5, 0.55, c.toothFar);
  cone([[jaw(-1.6, 1.3), 1.5], [jaw(2, 1.35), 1.05], [jaw(6.5, 1.15), 0.72], [jaw(10.4, 0.95), 0.75], [jaw(11.4, 0.8), 0.55]], { base: c.jaw, back: c.jawTop, belly: shade(c.jaw, 0.86) });
  if (g > 0.12) { cone([[jaw(0.6, 0.62), 0.4], [jaw(9.6, 0.42), 0.32]], { base: '#c0646c' }, { plain: true }); cone([[up(0.8, 0.75), 0.42], [up(10, 0.66), 0.32]], { base: '#8e3c46' }, { plain: true }); }
  cone([[up(-2.4, -0.4), 2.5], [up(0.4, -0.5), 2.2]], skin, { seam: true });                                                              // el cráneo, chato
  cone([[up(0.2, -0.1), 1.9], [up(3.4, 0.05), 1.25], [up(7, 0.2), 0.9], [up(9.6, 0.12), 0.92], [up(11.6, 0.05), 1.05], [up(12.2, 0.15), 0.8]], skin);   // el hocico, con la punta abultada
  { const [p, q] = up(11.7, -0.95); voval(p, q, 0.75 * k, 0.5 * k, c.back); voval(p + 0.2 * k, q - 0.16 * k, 0.3 * k, 0.2 * k, c.line); }   // la nariz, arriba
  for (const u of [3.2, 5, 6.6, 8.2]) { const [p, q] = up(u, -0.86 + u * 0.03); voval(p, q, 0.5 * k, 0.3 * k, c.band); }                     // los bultos del hocico
  if (g <= 0.12) for (let i = 0; i <= 22; i++) { const u = 0.4 + i * 0.52, [p, q] = up(u, 0.98 + Math.sin(u * 1.5) * 0.16); R(Math.round(p), Math.round(q), Math.max(1, Math.round(0.55 * k)), Math.max(1, Math.round(0.2 * k)), c.line); }
  for (const [u, l] of [[2.2, 1], [3.5, 1.5], [4.7, 1.1], [6, 1.6], [7.3, 1], [8.4, 1.3], [10.2, 1.7], [11.5, 1.1]]) tooth(up, u, 0.8, l, 0.6);   // los de arriba, por afuera
  for (const [u, l] of [[2.9, 1.1], [5.3, 1.3], [6.7, 1], [9.2, 2.7], [10.9, 1.2]]) tooth(jaw, u, 0.75, -l, l > 2 ? 0.95 : 0.55);         // los de abajo, cruzados: el colmillo grande pasa por la muesca del hocico
  // el ojo, sobre una torrecita: es lo que asoma del agua
  { const [p, q] = up(-0.2, -2.5); cone([[[p, q + 0.5 * k], 1.25], [[p, q], 1.1]], { base: c.base, back: c.back, belly: c.base }); voval(p + 0.25 * k, q - 0.05 * k, 0.85 * k, 0.7 * k, c.line);
    if (B.shut) R(Math.round(p - 0.4 * k), Math.round(q), Math.max(2, Math.round(1.3 * k)), Math.max(1, Math.round(0.2 * k)), c.back);
    else { voval(p + 0.3 * k, q - 0.05 * k, 0.62 * k, 0.55 * k, c.iris); R(Math.round(p + 0.22 * k), Math.round(q - 0.55 * k), Math.max(1, Math.round(0.24 * k)), Math.max(1, Math.round(1 * k)), '#140f0c'); px(Math.round(p + 0.02 * k), Math.round(q - 0.35 * k), '#fff6d8'); }
    for (const [u, v, l] of [[-0.6, -3.3, 1.1], [-1.9, -2.6, 1.3], [-3.2, -2.2, 1.2]]) { const [s, t] = up(u, v), [m, n] = up(u - l * 0.8, v - l * 0.7); limb(s, t, m, n, 0.85 * k, 0.24 * k, c.bone, 0); } }   // los espolones de la nuca
  { const [p, q] = up(-2.2, 0.3); limb(p, q, p - 0.9 * k, q + 0.5 * k, 0.3 * k, 0.2 * k, c.line, 0); }                                     // el oído, un tajo
  { const [p, q] = up(6.2, -0.7); voval(p, q, 1.1 * k, 0.36 * k, c.moss); limb(p + 0.4 * k, q + 0.1 * k, p + 0.7 * k, q + 1.7 * k, 0.34 * k, 0.2 * k, c.moss, 0); }   // un alga enganchada
}
head.snout = [0.6, 0.2, 11.4, 3.2, 1.8];
// La pata: corta, gruesa y abierta para el costado, con los dedos largos.
function leg(P, L, J, near, hx, hy, kx, ky, ex, ey, fx, fy) {
  const k = K(P), c = P.col, b = near ? 0 : -0.5, t = near ? c.base : c.far, s = near ? c.limb2 : c.farSock, Y = fy - 0.7 * k, fr = J.front, out = near ? 1 : 0, mx = (hx + fx) / 2 + (fr ? -1.7 : 1.5) * k, my = (hy + fy) / 2 + 0.2 * k;   // el codo para atrás, la rodilla para adelante
  for (const [u, v] of [[2.5, 0.15], [1.8, 0.45], [0.9, 0.6]]) { const x = fx + u * k, y = Y + v * k; limb(fx, Y, x, y, 0.9 * k, 0.7 * k, near ? c.paw : c.farPaw, 0); limb(x, y, x + 0.95 * k, y + 0.28 * k, 0.6 * k, 0.24 * k, near ? c.claw : c.farClaw, 0); }
  flesh([[mx, my, 1.45 * k], [fx - 0.2 * k, Y - 0.2 * k, 1.1 * k]], { base: s, back: s, belly: shade(s, 0.9) }, { bias: b, fur: P.fur, u: 12, seam: near });
  flesh([[hx, hy + 0.4 * out * k, (fr ? 2.1 : 2.7) * k], [mx, my, 1.7 * k]], { base: t, back: near ? c.base : t, belly: shade(t, 0.9) }, { bias: b, fur: P.fur, u: 3, seam: near });
  if (near) for (const [u, v, r] of [[0.2, -0.7, 0.6], [0.5, 0.5, 0.55], [0.75, -0.2, 0.45]]) voval(hx + (mx - hx) * u + v * k, hy + (my - hy) * u + 0.3 * k, r * k, r * 0.62 * k, c.band);
}

// ---- las posturas ---- Siempre en cuatro patas y pegado al suelo.
const up = (o = {}) => ({ h: 1, f: 1, head: [3.6, -0.6], snout: 0.04, tail: TAIL.rest, ...o });
const FLAT = { legs: 'fold', fx: [2.5, 1.8], tail: TAIL.lie };
const POSE = {
  stand: up({ h: 0.86, f: 0.88 }), walk: up({ h: 1.02, f: 1.02, head: [3.8, -0.4] }), run: up({ h: 1.06, f: 1, head: [4.4, 0], tail: TAIL.run, fast: true }), stalk: up({ h: 0.72, f: 0.7, head: [4.2, 0.4], tail: TAIL.run }),
  alert: up({ h: 0.95, f: 1.16, head: [3, -1.8], snout: -0.16 }), drink: up({ h: 0.9, f: 0.66, head: [4, 6], snout: 0.18, ground: true }), eat: up({ h: 0.92, f: 0.7, head: [4, 6], snout: 0.24, ground: true }),
  bite: up({ h: 0.92, f: 0.96, dx: [0, 1], head: [4.6, 0], snout: 0.05, tail: TAIL.up, fast: true }), lash: up({ h: 1, f: 0.95, head: [4, -0.6], tail: TAIL.up, fast: true, tailK: 22 }),
  lie: { h: 0.62, f: 0.6, head: [4, 1.4], snout: 0.04, ...FLAT }, sleep: { h: 0.6, f: 0.56, head: [4.2, 6], snout: 0.02, ground: true, ...FLAT }, sun: { h: 0.62, f: 0.68, head: [3.8, -0.2], snout: -0.02, ...FLAT },
  roar: up({ h: 0.8, f: 1.2, head: [2.6, -2.2], snout: -0.42, tail: TAIL.up, fast: true }), roll: { h: 0.85, f: 0.85, legs: 'tuck', head: [4.4, 0], snout: 0, tail: TAIL.swim, fast: true }, haul: up({ h: 0.98, f: 0.9, head: [4.2, 0.4], snout: 0.12, tail: TAIL.run }),
  writhe: up({ h: 0.7, f: 0.72, head: [3.4, 0.6], snout: 0.3, sag: -0.8, tail: TAIL.up, fast: true }),
  swim: { h: 1, f: 0.98, legs: 'tuck', head: [4, -0.5], snout: 0.02, tail: TAIL.swim },
};
Object.assign(POSE, { low: POSE.swim, flee: POSE.run, graze: POSE.eat, root: POSE.eat, dig: POSE.eat, browse: POSE.stand, reach: POSE.alert, rear: POSE.alert, listen: POSE.alert, lick: POSE.stand, rub: POSE.stand, crow: POSE.roar, proud: POSE.alert, butt: POSE.bite,
  sink: { ...POSE.swim }, held: { ...POSE.stand, legs: 'hang' } });
export const sobekDef = ({ legs, pal, poses }) => ({
  W: 92, H: 30, big: true, giant: true, hipX: -5.5, shX: 7, hipH: 6.6, shH: 6.4, r: [4.3, 5, 4.9, 4], bk: [0, 0.04, 0.02, 0], neck: [2, -0.3], neckR: 3.6, headR: 3, fur: { n: 0.2, e: 0, s: 2.4 },
  legs: legs(-5.5, 7, { a: 3.2, b: 3, c: 1.4, w: 3, w2: 4, paw: 4, m: 8, dy: 1.2 }, { a: 3, b: 2.8, c: 1.2, w: 3, w2: 4, paw: 4, m: 7, dy: 1.4 }).map(L => ({ ...L, dx: L.near ? -0.4 : 1.4, draw: leg })),
  gaits: { walk: { duty: 0.7, offs: [0, 0.5, 0.5, 0], stride: 6.4, lift: 1.3, bob: 0.4 }, run: { duty: 0.48, offs: [0, 0.12, 0.5, 0.62], stride: 9, lift: 2, bob: 1, flex: 1.2, rock: 1, beats: 1 } },
  tail: { root: [-2.8, 0.2], n: 9, len: 3.4, w: [7.6, 6.8, 6, 5.1, 4.2, 3.4, 2.6, 1.9, 1.2], rest: TAIL.rest, k: 8, grav: 14, damp: 0.84, wave: 0.3, col: (i, n, c) => (i % 2 ? c.ring : c.base) },
  pose: { ...poses(TAIL), ...POSE },
  head, under, over, neckCol: { bellyAt: 0.3 },
  pal: c => { const lt = mix(c, '#e8dcae', 0.62); return pal(c, { back: shade(c, 0.74), belly: lt, bellyAt: 0.42, near: c, limb: c, limb2: shade(c, 0.86), far: shade(c, 0.62), sock: shade(c, 0.86), farSock: shade(c, 0.54), paw: shade(c, 0.74), farPaw: shade(c, 0.46), muzzle: '#e4d8ba',
    cheek: lt, jaw: lt, jawTop: shade(c, 0.9), spot: shade(c, 0.6), band: shade(c, 0.58), scale: shade(c, 0.8), ring: shade(c, 0.84), line: shade(c, 0.28), iris: '#f0c22e', tooth: '#f2ead0', toothFar: '#b8ae90', claw: '#d9cca6', farClaw: '#8f8768',
    bone: '#b9ad86', boneLo: '#857a58', boneHi: '#ece2c0', boneFar: '#5f583f', moss: '#4d8a35', mossHi: '#7fb84a', reed: '#6f9a3c', reedLo: '#4c7430', reedHi: '#a4c45a', cat: '#7a4a26', rim: shade(c, 0.3) }); },
});
