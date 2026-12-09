// Cuerpos físicos (body.js) de la orilla: la rana y la tortuga marina. Como los demás, no tienen cuadros dibujados: la
// columna, las patas con cinemática inversa (los pies se quedan donde pisaron) y la cabeza con su resorte salen de lo que
// hace cada una en el mundo.
// · La rana: sentada con las ancas plegadas en Z. Para saltar, las patas de atrás se quedan pisando y el cuerpo se
//   levanta: las patas se estiran solas (eso es el empujón); en el aire va estirada, las manos adelante; al caer apoya
//   las manos primero y recoge las patas de golpe. Respira con la garganta y al croar infla el buche.
// · La tortuga marina: el caparazón va encima de la columna y se inclina con ella; las aletas de adelante son patas largas
//   que se estiran, se apoyan en la arena y tiran del cuerpo (las dos a la vez, como las de verdad), que se levanta un poco
//   con cada brazada; las de atrás empujan; cavando el nido tiran arena; en el agua las aletas reman.
import { newBody, stepBody, paintBody, bodyKey, mix, shade, px, R, line, oval } from './body.js';
import { bake, now, blink, frac } from './rig-kit.js';
import { lookOf } from './bodies.js';

// ---------------------------------------------------------------- rana
const F_COL = { base: '#5aa83c', back: '#3a7a2c', belly: '#e8d8a0', far: '#3a7a2c', near: '#4e9a34', paw: '#4e9a34', farPaw: '#356a28',
  spot: '#2f6a24', rim: '#24521c', bellyAt: 0.45 };
function frogHead(B, P, x, y, a) {
  const c = P.col, th = B.throat ?? 0, sac = B.sac ?? 0;
  if (sac) { oval(x + 0.6, y + 1.6, sac, sac * 0.8, '#efe6c4'); px(Math.round(x + 0.6), Math.round(y + 1.2), '#ffffff'); }   // el buche inflado
  oval(x, y, 2.6, 1.6, c.base);                                           // cabeza ancha y chata
  R(Math.round(x - 1.5), Math.round(y + 0.6 + th * 0.5), 4, 1, c.belly);  // la garganta, que sube y baja
  R(Math.round(x - 1), Math.round(y + 0.3), 4, 1, c.rim);                 // la boca, de oreja a oreja
  const ex = Math.round(x - 0.2), ey = Math.round(y - 1.8 + (B.shut ? 1 : 0));   // el ojo saltón, arriba (se hunde al parpadear)
  R(ex - 1, ey, 3, 2, c.back); px(ex, ey, '#f2d060'); if (!B.shut) px(ex, ey, '#141018');
  if (!B.shut) px(ex + 1, ey, '#f2d060');
}
const FROG = {
  hipX: -2.2, shX: 1.6, hipH: 1.8, shH: 3.4, r: [2.6, 2.7, 2.4, 2], neck: [0.8, -0.6], neckR: 1.7, headR: 1.8,
  legs: [{ x: -0.8, front: false, near: false, dx: 0.4, dy: 0.6, a: 2.8, b: 2.8, c: 2.6, w: 2, w2: 1, paw: 3 },
    { x: -1.2, front: false, near: true, dx: -0.2, dy: 0.6, a: 2.8, b: 2.8, c: 2.6, w: 2, w2: 1, paw: 3 },
    { x: 2.4, front: true, near: false, dx: 0.3, dy: 1, a: 1.4, b: 1.5, c: 0.5, w: 1, w2: 1, paw: 2 },
    { x: 2.1, front: true, near: true, dx: 0, dy: 1, a: 1.4, b: 1.5, c: 0.5, w: 1, w2: 1, paw: 2 }],
  gaits: { walk: { duty: 0.7, offs: [0, 0.5, 0.5, 0], stride: 2, lift: 1, bob: 0.3 }, run: { duty: 0.7, offs: [0, 0.5, 0.5, 0], stride: 2, lift: 1, bob: 0.3 } },
  tail: { root: [0, 0], n: 1, len: 0.3, w: [1], rest: [3.14], k: 20, grav: 0, col: () => F_COL.base },
  pose: {
    stand: { h: 1, f: 1, legs: 'fold', head: [1.2, -1.2], snout: 0 },
    sing: { h: 1.05, f: 1.15, legs: 'fold', head: [1, -1.6], snout: -0.2 },
    eat: { h: 0.95, f: 0.85, legs: 'fold', head: [2, -0.4], snout: 0.2, fast: true },
    push: { h: 2.2, f: 3, head: [1.6, -1.6], snout: -0.3, fast: true },   // el cuerpo sube y las patas, que siguen pisando, se estiran
    fly: { h: 1.4, f: 1.6, legs: 'leap', head: [2, -0.8], snout: -0.1, fast: true },
    land: { h: 1.4, f: 0.6, legs: 'leap', head: [2, 0.4], snout: 0.3, fast: true },
    hib: { h: 0.7, f: 0.75, legs: 'fold', head: [1, 0], snout: 0.2 },
  },
  head: frogHead,
};
export function frogBody(c, s, t) {
  const B = (s.body ??= newBody(FROG)), air = (c.s === 'hop' || c.s === 'dive') && s.z > 0.015, p = c.p ?? 0.5;
  if (!s.spots) { let r = Math.floor(s.q * 1e6) || 7; const n = () => (r = (r * 16807) % 2147483647) / 2147483647; s.spots = Array.from({ length: 4 }, () => [n() * 6, -0.9 + n() * 0.6, 0.6 + n() * 0.5, null]); s.P = { ...FROG, col: F_COL, spots: s.spots }; }
  let mode = 'stand';
  if (air) mode = p < 0.2 ? 'push' : p > 0.7 ? 'land' : 'fly';
  else if (c.s === 'hib' || c.s === 'under') mode = 'hib';
  else if (c.s === 'eat' || c.lick) mode = 'eat';
  else if (c.sing) mode = 'sing';
  if (s.mood === 'freeze' || s.mood === 'hes') mode = air ? mode : 'stand';
  B.throat = 0; B.sac = 0;
  if (!air) {
    B.throat = Math.sin(t * 17 + s.q * 7) > 0.3 ? 1 : 0;                  // respira con la garganta, rapidito
    if (c.sing) { const k = frac(t / 1.15 + s.q); B.sac = k < 0.6 ? (k < 0.1 ? 1 : k < 0.45 ? 2.6 : 1.8) : 0; B.throat = 0; }
  }
  const look = air ? [0, 0] : lookOf(s, t, 'stand').map(v => v * 0.3);
  stepBody(B, s.P, { mode, step: air ? 0 : s.step * 0.5, v: 0, look }, s.dt);
  B.shut = mode === 'hib' || (!air && blink(s, t, 2, 7));
  const W = 22, H = 16, ox = 11, oy = 14;
  const key = bodyKey(B) + (B.shut ? 1 : 0) + B.throat + B.sac;
  const img = bake(s, key, W, H, () => paintBody(B, s.P, ox, oy, null), F_COL.rim);
  return { img, ax: ox, ay: oy };
}

// ---------------------------------------------------------------- tortuga marina
const T_COL = { base: '#7c8f86', back: '#5e6e66', belly: '#c8d0b8', far: '#4e5e58', near: '#7c8f86', paw: '#6a7c74', farPaw: '#4e5e58',
  shell: '#7a5a32', shellD: '#5a4024', shellL: '#8e7244', scute: '#4a3420', rim: '#3a3022' };
function turtleHead(B, P, x, y, a) {
  const c = P.col;
  oval(x, y, 1.9, 1.5, c.base);
  R(Math.round(x - 1), Math.round(y - 1.4), 2, 1, c.back);                // las escamas de arriba de la cabeza
  oval(x + 1.6 + Math.cos(a) * 0.4, y + 0.3 + Math.sin(a) * 0.4, 1, 0.9, c.base);   // el pico
  px(Math.round(x + 2.2), Math.round(y + 0.6), c.far);
  if (B.shut) R(Math.round(x), Math.round(y - 0.4), 2, 1, c.far); else px(Math.round(x + 0.6), Math.round(y - 0.4), '#141018');
}
function shell(B, P) {                                                    // el caparazón, encima de la columna e inclinado con ella
  const c = P.col, [hx, hy] = B.spine[0], [sx, sy] = B.spine[3], a = Math.atan2(sy - hy, sx - hx), mx = (hx + sx) / 2, my = (hy + sy) / 2 + 1;
  const ca = Math.cos(a), sa = Math.sin(a), L = 7.4, Hh = 4.2;
  for (let j = -Hh - 1; j <= 1.5; j += 0.5) for (let i = -L - 1; i <= L + 1; i += 0.5) {
    const u = i / L, v = -j / Hh;
    if (v < -0.2 || u * u + v * v > 1) continue;                          // media cúpula, con el borde un poco por debajo
    const X = mx + i * ca - j * sa, Y = my + i * sa + j * ca;
    const scute = Math.abs(Math.sin(u * 5.2)) < 0.18 && v > 0.12 || (v > 0.5 && v < 0.6);
    R(Math.round(X), Math.round(Y), 1, 1, v < 0.05 ? c.shellL : scute ? c.scute : v > 0.75 ? c.shellD : c.shell);
  }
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
    stand: { h: 1, f: 1, head: [1.2, 0], snout: 0.1 },
    walk: { h: 1, f: 1.05, head: [1.6, -0.3], snout: 0 },
    look: { h: 1, f: 1.1, head: [2.6, -1], snout: -0.2 },
    dig: { h: 1.2, f: 0.9, fx: [-2, 0], head: [1, 0.4], snout: 0.2 },
    swim: { h: 1, f: 1, legs: 'paddle', head: [1.6, -0.6], snout: 0 },
    breath: { h: 1, f: 1.2, legs: 'paddle', head: [2.4, -2.2], snout: -0.3 },
  },
  head: turtleHead,
};
export function turtleBody(c, s, t, o) {
  const wet = !!o?.wet, B = (s.body ??= newBody(TURTLE));
  if (!s.P) s.P = { ...TURTLE, col: T_COL };
  let mode = wet ? (now(s, 'breath', t, 3, 9, 1.5) >= 0 ? 'breath' : 'swim') : c.s === 'dig' ? 'dig' : s.v > 0.02 ? 'walk' : now(s, 'look', t, 2, 6, 1.2) >= 0 ? 'look' : 'stand';
  stepBody(B, s.P, { mode, step: s.step * 0.55, v: wet ? 0 : s.v * 18, slope: wet ? 0 : o?.slope ?? 0, wet }, s.dt);
  B.shut = blink(s, t, 2.5, 7);
  const sand = mode === 'dig' && Math.sin(t * 7 + s.q * 4) > 0.6;
  const W = 34, H = 16, ox = 15, oy = 13;
  const key = bodyKey(B) + (B.shut ? 1 : 0) + mode + (sand ? 1 : 0);
  const img = bake(s, key, W, H, () => paintBody(B, s.P, ox, oy, { over: () => {
    shell(B, s.P);
    if (sand) { px(ox - 11, oy - 5, '#e8d8a0'); px(ox - 12, oy - 7, '#e8d8a0'); px(ox - 10, oy - 8, '#c8b478'); }   // la arena que vuela
  } }), T_COL.rim);
  return wet ? { img, ax: ox, ay: oy - 3, water: true } : { img, ax: ox, ay: oy };
}
