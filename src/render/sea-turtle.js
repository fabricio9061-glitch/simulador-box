// La tortuga marina en la playa, con cuerpo físico (body.js) y el caparazón de carapace.js, bajo y en punta hacia la cola. Las
// aletas de adelante son patas largas que se estiran, se apoyan en la arena y tiran del cuerpo (las dos a la vez, como las de
// verdad), que se levanta un poco con cada brazada; las de atrás empujan; cavando el nido tiran arena.
// Nadando se la ve desde arriba, como a los peces: turtleAbove, en from-above.js.
import { newBody, stepBody, bodyKey, px, R, voval, flesh } from './body.js?v=306';
import { bake, now, blink, origin, put } from './rig-kit.js?v=306';
import { tones } from './pixel-light.js?v=306';
import { carapace, K } from './carapace.js?v=306';

// piel verde agua con escamas oscuras de borde claro; placas pardas que se aclaran al medio
export const SEA_COL = { base: '#7fa58e', back: '#54796a', belly: '#e2e0b8', far: '#4e7062', scale: '#3f6256', pale: '#bcd0b0', beak: '#d8cfa0', ink: '#141a18',
  plate: '#c68c42', shell: '#8a5a2e', seam: '#50321c', edge: '#b08a4c', edgeD: '#5e4426', plastron: '#e8dca4', plastronD: '#b09c60' };
export const SEA_YOUNG = { ...SEA_COL, base: '#5c706c', back: '#3c4c4c', far: '#364444', scale: '#2e3a3a', pale: '#9aaca4', plate: '#7c6444', shell: '#4e3c2a', seam: '#2a2018', edge: '#94805c', edgeD: '#4a3c2c' };
const LOW = { L: 13.4, H: 9.6, e: 2.1, lean: 0.14, rim: 0.17 }, TINY = { L: 11, H: 8, e: 2, n: 3, rim: 0.22 };
const W = 60, HH = 32, OX = 27, OY = 26;

function head(c, x, y, a, h, shut) {
  const nx = x + (2.5 + Math.cos(a) * 0.5) * h, ny = y + 0.8 + Math.sin(a) * 1.4;
  voval(nx, ny, 2 * h, 1.6 * h, { base: c.pale, back: c.base, belly: c.belly, backAt: -0.4 });   // el pico ganchudo
  voval(x, y, 3.5 * h, 2.8 * h, { base: c.base, back: c.back, belly: c.belly, backAt: -0.4, bellyAt: 0.45 }, { seam: true });
  for (const [i, j] of [[-2, -2], [0, -2], [2, -1], [-1, 0], [-2, 1]]) px(Math.round(x + i * h), Math.round(y + j * h), c.scale);   // las escamas de la cabeza
  px(Math.round(nx + 1.3 * h), Math.round(ny + 0.6), c.beak); R(Math.round(nx - 0.6), Math.round(ny + 0.9), 2, 1, c.scale);
  const ex = Math.round(x + 0.6 * h), ey = Math.round(y - 0.8);
  if (shut) R(ex, ey + 1, 2, 1, c.scale); else { R(ex, ey, 2, 2, c.ink); px(ex, ey, '#eef4e4'); px(ex - 1, ey + 1, c.pale); }
}
// Una aleta: ancha en el hombro, con el codo marcado, y en punta; las escamas del borde de adelante, oscuras.
function flipper(c, x0, y0, x1, y1, w, near) {
  const bx = x0 + (x1 - x0) * 0.42, by = Math.min(y0, y1) + Math.abs(y1 - y0) * 0.35;
  flesh([[x0, y0, w], [bx, by, w * 0.95], [x0 + (x1 - x0) * 0.75, by + (y1 - by) * 0.7, w * 0.72], [x1, y1 - 0.9, 0.9]], near ? { base: c.base, back: c.back, belly: c.pale, backAt: -0.3, bellyAt: 0.62 } : { base: c.far }, { plain: !near, seam: near });
  if (near) for (const f of [0.25, 0.5, 0.75]) { const x = bx + (x1 - bx) * f, y = by + (y1 - by) * f; px(Math.round(x), Math.round(y - 0.6), c.scale); px(Math.round(x - 1), Math.round(y + 0.4), c.scale); }
}
const TURTLE = {
  hipX: -5.5, shX: 5, hipH: 2.6, shH: 3, r: [1.6, 1.8, 1.8, 1.6], neck: [2.6, -0.4], neckR: 1.4, headR: 1.6,
  legs: [{ x: -6.5, front: false, near: false, dx: 0, dy: 0.5, a: 1.8, b: 1.8, c: 1.6, w: 2, w2: 2, paw: 3 },
    { x: -7, front: false, near: true, dx: -0.5, dy: 0.5, a: 1.8, b: 1.8, c: 1.6, w: 2, w2: 2, paw: 3 },
    { x: 9, front: true, near: false, dx: -1, dy: 0.5, a: 3.4, b: 3.6, c: 1.4, w: 3, w2: 2, paw: 3 },
    { x: 8.5, front: true, near: true, dx: -1.5, dy: 0.8, a: 3.4, b: 3.6, c: 1.4, w: 3, w2: 2, paw: 3 }],
  // en la arena: las dos aletas de adelante juntas (se estiran, apoyan y tiran), las de atrás empujan a contratiempo
  gaits: { walk: { duty: 0.62, offs: [0.5, 0.5, 0, 0], stride: 4.5, lift: 1.4, bob: 0.9, beats: 1 }, run: { duty: 0.55, offs: [0.5, 0.5, 0, 0], stride: 5, lift: 1.6, bob: 1, beats: 1 } },
  tail: { root: [-2, 0.3], n: 1, len: 1.4, w: [1], rest: [2.9], k: 10, grav: 10 },
  pose: {
    stand: { h: 1, f: 1, head: [2, -0.9], snout: 0.1 },
    walk: { h: 1, f: 1.05, head: [2.4, -1.2], snout: 0 },
    look: { h: 1, f: 1.1, head: [2.9, -2], snout: -0.2 },
    dig: { h: 1.2, f: 0.9, fx: [-2, 0], head: [1.6, 0.4], snout: 0.2 },
    bask: { h: 0.75, f: 0.8, fx: [1.5, 2.5], head: [3.2, -1], snout: -0.1 },   // al sol: aplastada, el cuello estirado
  },
};
function paint(B, c, G, baby, sand) {
  const k = ([x, y]) => [x * K, y * K], [hx, hy] = k(B.spine[0]), [sx, sy] = k(B.spine[3]), a = Math.atan2(sy - hy, sx - hx), mx = (hx + sx) / 2, my = (hy + sy) / 2 + 2.2;
  const fins = near => B.legs.forEach((L, i) => { const J = TURTLE.legs[i]; if (J.near === near) flipper(c, L.top[0] * K, L.top[1] * K + 0.6, L.fx * K + (J.front ? 2 : -2), L.fy * K, J.front ? 2.7 : 2.1, near); });
  fins(false);
  flesh([[hx - 2, hy + 1.6, 2], [mx, my, 2.4], [sx + 3, sy + 1.6, 2]], { base: c.seam, belly: c.plastronD, bellyAt: 0.3 });
  const [nx, ny] = k(B.nb), [x, y] = k(B.head);
  flesh([[sx + 1, sy + 0.4, 2.8], [nx, ny + 0.4, 2.6], [x - 0.6, y + 0.4, 2.3]], { base: c.base, back: c.back, belly: c.belly, bellyAt: 0.3 });
  head(c, x, y, B.ha, baby ? 1.25 : 1, B.shut);
  carapace(mx - 0.6, my, a, 1, G, c);
  fins(true);
  if (sand) for (const [i, j, q] of [[-17, -8, '#e8d8a0'], [-20, -11, '#f2e6b8'], [-15, -13, '#c8b478'], [-22, -6, '#dcc88c'], [-18, -4, '#c8b478']]) R(i, j, 2, 1, q);   // la arena que vuela
}
export function turtleBody(c, s, t, o) {
  const B = (s.body ??= newBody(TURTLE)), baby = !!c.young, col = baby ? SEA_YOUNG : SEA_COL;
  if (c.s === 'flip') return onBack(s, col);
  const mode = c.s === 'bask' ? 'bask' : c.s === 'dig' ? 'dig' : s.v > 0.02 ? 'walk' : now(s, 'look', t, 2, 6, 1.2) >= 0 ? 'look' : 'stand';
  stepBody(B, TURTLE, { mode, step: s.step * 0.55, v: s.v * 18, slope: o?.slope ?? 0 }, s.dt);
  B.shut = (mode === 'bask' && now(s, 'doze', t, 4, 10, 6) >= 0) || blink(s, t, 2.5, 7);
  const sand = mode === 'dig' && Math.sin(t * 7 + s.q * 4) > 0.6, key = bodyKey(B) + (B.shut ? 1 : 0) + mode + (sand ? 1 : 0) + (baby ? 'b' : '');
  const img = bake(s, key, W, HH, () => { origin(OX, OY); paint(B, col, baby ? TINY : LOW, baby, sand); origin(0, 0); });
  return { img, ax: OX, ay: OY, k: K };
}
// Muerta: panza arriba, las aletas caídas (dead.js le agrega lo que le pasó).
function onBack(s, c) {
  const img = bake(s, 'flip', W, HH, () => {
    origin(OX, OY);
    const my = -LOW.H + 0.6, L = LOW.L;
    flipper(c, 7, my, 13, my - 5, 2.4, false);
    flesh([[L - 3, my + 1, 2.6], [L + 4, -3.4, 2.4]], { base: c.base, back: c.belly, belly: c.back });
    carapace(0, my, 0, -1, LOW, c);
    const T = tones(c.plastron), D = tones(c.plastronD);
    for (let i = -L + 1; i <= L - 1; i++) for (let j = 0; j < 4; j++) if (Math.abs(i) < L - j * 1.6) put(i, Math.round(my - 1 - j), (i + 26) % 5 === 0 ? D[3] : T[Math.min(5, 2 + j)]);
    flipper(c, 6, my - 1, 2, my + 5, 2.5, true); flipper(c, -9, my - 1, -14, my + 3, 1.9, true);
    const x = L + 5, y = -3;
    voval(x + 2.6, y + 0.2, 2, 1.5, { base: c.pale, back: c.belly, belly: c.base });
    voval(x, y, 3.5, 2.7, { base: c.base, back: c.belly, belly: c.back, backAt: -0.3 }, { seam: true });
    R(x + 1, y, 2, 1, c.scale); px(x - 2, y + 1, c.scale); px(x, y + 1, c.scale);
    origin(0, 0);
  });
  return { img, ax: OX, ay: OY, k: K };
}
