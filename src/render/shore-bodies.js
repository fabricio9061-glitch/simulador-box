// Cuerpos físicos (body.js) de la orilla: la rana y la tortuga marina. Como los demás, no tienen cuadros dibujados: la
// columna, las patas con cinemática inversa (los pies se quedan donde pisaron) y la cabeza con su resorte salen de lo que
// hace cada una en el mundo.
// · La rana: sentada con las ancas plegadas en Z. Para saltar, las patas de atrás se quedan pisando y el cuerpo se
//   levanta: las patas se estiran solas (eso es el empujón); en el aire va estirada, las manos adelante; al caer apoya
//   las manos primero y recoge las patas de golpe. Respira con la garganta y al croar infla el buche.
// · La tortuga marina: el caparazón va encima de la columna y se inclina con ella; las aletas de adelante son patas largas
//   que se estiran, se apoyan en la arena y tiran del cuerpo (las dos a la vez, como las de verdad), que se levanta un poco
//   con cada brazada; las de atrás empujan; cavando el nido tiran arena; en el agua las aletas reman.
import { newBody, stepBody, paintBody, bodyKey, mix, shade, px, R, line, voval, flesh, limb } from './body.js?v=255';
import { tones } from './pixel-light.js?v=255';
import { put, bake, now, blink, frac, clamp } from './rig-kit.js?v=255';
import { lookOf } from './bodies.js?v=255';

// ---------------------------------------------------------------- rana
const F_COL = { base: '#6bb544', back: '#478f34', belly: '#eee0a8', far: '#3c7a2e', near: '#5ba53c', paw: '#86c456', farPaw: '#4a8a38', limb: '#5ba53c', limb2: '#6bb544',
  spot: '#2f6e2a', rim: '#24521c', bellyAt: 0.4 };
function frogHead(B, P, x, y, a) {
  const c = P.col, th = B.throat ?? 0, sac = B.sac ?? 0;
  if (sac) { voval(x + 0.8, y + 1.7, sac * 1.05, sac * 0.9, '#f2e9c8', { bias: 0.2 }); px(Math.round(x + 1), Math.round(y + 1), '#ffffff'); }   // el buche inflado
  voval(x + 0.3, y + 0.2, 3, 2.1, { base: c.base, back: c.back, belly: c.belly, backAt: -0.55, bellyAt: 0.3 });   // cabeza ancha y chata, la garganta clara
  if (th) R(Math.round(x - 0.5), Math.round(y + 1.8), 3, 1, c.belly);     // la garganta, que sube y baja
  line(Math.round(x - 1), Math.round(y + 0.7), Math.round(x + 2.4), Math.round(y + 0.4), '#2f6426');   // la boca, de oreja a oreja
  const ex = Math.round(x), ey = Math.round(y - 2.3 + (B.shut ? 1 : 0));   // el ojo saltón, arriba (se hunde al parpadear)
  voval(ex + 0.5, ey + 1, 1.7, 1.5, c.base, { bias: 0.2 });
  if (!B.shut) { px(ex, ey, '#f6d65e'); px(ex + 1, ey, '#141018'); px(ex, ey + 1, '#d89a34'); } else R(ex, ey + 1, 2, 1, c.back);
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
    if (c.sing) { s.sac = (s.sac ?? 0) + ((c.puff ? 2.6 : 0) - (s.sac ?? 0)) * Math.min(1, s.dt * 14); B.sac = s.sac > 2.1 ? 2.6 : s.sac > 1.2 ? 1.8 : s.sac > 0.4 ? 1 : 0; if (B.sac) B.throat = 0; }   // infla el buche en cada croac (ai/wild-ethology.js)
  }
  const look = air ? [0, 0] : lookOf(s, t, 'stand').map(v => v * 0.3);
  stepBody(B, s.P, { mode, step: air ? 0 : s.step * 0.5, v: 0, look }, s.dt);
  B.shut = mode === 'hib' || (!air && blink(s, t, 2, 7));
  const W = 22, H = 16, ox = 11, oy = 14;
  const key = bodyKey(B) + (B.shut ? 1 : 0) + B.throat + B.sac;
  const stub = c.young && (c.born == null || (c.age ?? 0) < 3 * 3600);    // la ranita recién salida del agua: con el muñón de la cola
  const img = bake(s, key + (stub ? 't' : ''), W, H, () => paintBody(B, s.P, ox, oy, stub ? { over: () => { const [hx, hy] = B.spine[0]; R(Math.round(hx - 3), Math.round(hy), 3, 1, F_COL.near); px(Math.round(hx - 4), Math.round(hy), F_COL.back); } } : null), F_COL.rim);
  return { img, ax: ox, ay: oy };
}

// ---------------------------------------------------------------- tortuga marina
// piel verde agua con escamas claras; caparazón de placas pardas, cada una con su luz, y el borde de placas chicas
const T_COL = { base: '#86a08c', back: '#5f7a6c', belly: '#dcdcb4', spot: '#5a7466', far: '#546c60', near: '#7d9884', sock: '#9ab09a', farSock: '#5f786a', paw: '#9ab09a', farPaw: '#5f786a',
  shell: '#94672f', shellD: '#6c4824', shellL: '#c08d48', scute: '#523618', edge: '#a98044', rim: '#3a3022' };
const T_YOUNG = { ...T_COL, base: '#5a6a64', back: '#3e4a48', spot: '#3e4a48', near: '#5a6a64', sock: '#8a968a', paw: '#8a968a', shell: '#5c4830', shellD: '#3e3022', shellL: '#7a6240', scute: '#2e2318', edge: '#7a6648', rim: '#22201a' };
function turtleHead(B, P, x, y, a) {
  const c = P.col, h = P.hs ?? 1;
  voval(x + 1.7 + Math.cos(a) * 0.4, y + 0.5 + Math.sin(a) * 0.4, 1.4, 1.1, c.sock);   // el pico
  voval(x, y, 2.4 * h, 1.9 * h, { base: c.base, back: c.back, belly: c.belly, backAt: -0.35, bellyAt: 0.45 }, { seam: true });
  px(Math.round(x - 1), Math.round(y - 1), c.sock); px(Math.round(x + 2.4), Math.round(y + 0.8), c.far);
  if (B.shut) R(Math.round(x), Math.round(y - 0.5), 2, 1, c.far); else { px(Math.round(x + 0.6), Math.round(y - 0.5), '#141018'); px(Math.round(x - 0.4), Math.round(y - 0.5), c.sock); }
}
function shell(B, P) {                                                    // el caparazón, encima de la columna e inclinado con ella
  const c = P.col, [hx, hy] = B.spine[0], [sx, sy] = B.spine[3], a = Math.atan2(sy - hy, sx - hx), mx = (hx + sx) / 2, my = (hy + sy) / 2 + 1.4;
  const ca = Math.cos(a), sa = Math.sin(a), L = 8, Hh = 5, S = tones(c.shell), E = tones(c.edge), G = tones(c.scute);
  for (let Y = Math.floor(my - Hh - 3); Y <= my + 4; Y++) for (let X = Math.floor(mx - L - 2); X <= mx + L + 2; X++) {
    const qx = X + 0.5 - mx, qy = Y + 0.5 - my, i = qx * ca + qy * sa, j = -qx * sa + qy * ca, u = i / L, v = -j / Hh;   // u: -1 cola … 1 cabeza; v: 0 borde … 1 lomo
    const taper = u < 0 ? 1 : 1 + u * 0.12;                               // más alto adelante, en punta hacia la cola
    if (v < -0.26 || u * u + (v / taper) ** 2 > 1) continue;
    if (v < 0.08) { put(X, Y, E[(Math.floor(i / 2.3 + 20) & 1 ? 0 : 1) + (v > -0.1 ? 3 : 2)]); continue; }   // las placas del borde
    const w = Math.sqrt(Math.max(0.05, 1 - (v / taper) ** 2)), k = u / w * 2.1 + (v > 0.62 ? 0.5 : 0), f = k - Math.floor(k), seam = f < 0.14 || (v > 0.56 && v < 0.68);   // la fila del costado y la del lomo, a contrapaso
    const lit = v * 0.75 + (0.5 - Math.abs(f - 0.45)) * 0.5 + u * 0.12;
    put(X, Y, seam ? G[lit > 0.6 ? 4 : 3] : S[lit > 0.88 ? 5 : lit > 0.62 ? 4 : lit > 0.34 ? 3 : 2]);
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
    bask: { h: 0.75, f: 0.8, fx: [1.5, 2.5], head: [2.8, -0.6], snout: -0.1 },   // al sol: aplastada, el cuello estirado
    swim: { h: 1, f: 1, legs: 'paddle', head: [1.6, -0.6], snout: 0 },
    breath: { h: 1, f: 1.2, legs: 'paddle', head: [2.4, -2.2], snout: -0.3 },
  },
  head: turtleHead, spots: [[2, 0, 0.7], [8, -0.2, 0.7]],
};
export function turtleBody(c, s, t, o) {
  const wet = !!o?.wet, B = (s.body ??= newBody(TURTLE));
  if (!s.P) s.P = c.young ? { ...TURTLE, col: T_YOUNG, hs: 1.4 } : { ...TURTLE, col: T_COL };   // la tortuguita: oscura y cabezona
  const nap = wet && c.dozing;
  let mode = nap ? 'swim' : !wet && c.s === 'bask' ? 'bask' : wet ? (now(s, 'breath', t, 3, 9, 1.5) >= 0 ? 'breath' : 'swim') : c.s === 'dig' ? 'dig' : s.v > 0.02 ? 'walk' : now(s, 'look', t, 2, 6, 1.2) >= 0 ? 'look' : 'stand';
  stepBody(B, s.P, { mode, step: s.step * 0.55, v: wet ? 0 : s.v * 18, slope: wet ? 0 : o?.slope ?? 0, wet }, s.dt);
  B.shut = nap || (mode === 'bask' && now(s, 'doze', t, 4, 10, 6) >= 0) || blink(s, t, 2.5, 7);
  const sand = mode === 'dig' && Math.sin(t * 7 + s.q * 4) > 0.6;
  const W = 34, H = 16, ox = 15, oy = 13;
  const key = bodyKey(B) + (B.shut ? 1 : 0) + mode + (sand ? 1 : 0);
  const img = bake(s, key, W, H, () => paintBody(B, s.P, ox, oy, { over: () => {
    shell(B, s.P);
    if (sand) { px(ox - 11, oy - 5, '#e8d8a0'); px(ox - 12, oy - 7, '#e8d8a0'); px(ox - 10, oy - 8, '#c8b478'); }   // la arena que vuela
  } }), T_COL.rim);
  return wet ? { img, ax: ox, ay: oy - 3, water: true } : { img, ax: ox, ay: oy };
}

// ---------------------------------------------------------------- cangrejo (de frente)
// Ocho patas de verdad, cuatro por lado, cada una con dos tramos y la rodilla arriba y afuera (cinemática inversa). Camina de
// costado: cada pie queda clavado en la arena donde pisó y, cuando el cuerpo lo dejó atrás, se levanta y busca dónde pisar
// del otro lado; van de a cuatro alternadas (1 y 3 de un lado con 2 y 4 del otro), así nunca se cae. El caparazón baja un
// poquito cuando las patas que pisan cargan el peso. Las pinzas son brazos: escarbando, una baja a la arena y sube a la
// boca, y después la otra; persiguiendo, las dos arriba abriendo y cerrando. Los ojos, en sus palitos, cada uno por su lado.
const K_COL = { shell: '#d2572f', shellD: '#96371f', shellL: '#f09058', belly: '#e8a070', leg: '#c04c2a', legD: '#8c3420', claw: '#da6638', tip: '#f4c49a', eye: '#141018', rim: '#5a2414' };
const K_HIP = [[2.6, -3.4], [3.2, -3.1], [3.6, -2.7], [3.8, -2.2]], K_REST = [6, 8, 9.8, 11.2], K_GROUP = [0, 1, 0, 1];
function ik2(x0, y0, x1, y1, a, b, side) {                                // rodilla arriba y hacia afuera
  let dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 0.001;
  if (d > a + b - 0.01) { const k = (a + b - 0.01) / d; dx *= k; dy *= k; d = a + b - 0.01; }
  const ca = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), ang = Math.atan2(dy, dx) + side * Math.acos(ca);
  return [x0 + Math.cos(ang) * a, y0 + Math.sin(ang) * a, x0 + dx, y0 + dy];
}
export function crabBody(c, s, t) {
  const dt = clamp(s.dt, 0, 0.05), pick = c.s === 'pick' || c.s === 'eat', chase = c.s === 'chase';
  const dir = Math.abs(s.vx ?? 0) > 0.01 ? Math.sign(s.vx) : (s.lastDir ?? 1); s.lastDir = dir;
  s.trk = (s.trk ?? 0) + (s.step ?? 0) * 0.5 * dir;                       // lo que caminó de costado, en píxeles del dibujo
  if (!s.feet) s.feet = [-1, 1].flatMap(sd => K_REST.map((r, i) => ({ sd, i, plant: s.trk + sd * r, air: false, x: sd * r, lift: 0, t: 0, from: 0 })));
  const anyAir = g => s.feet.some(F => F.air && (K_GROUP[F.i] ^ (F.sd > 0 ? 1 : 0)) === g);
  let carry = 0;
  for (const F of s.feet) {
    const want = s.trk + F.sd * K_REST[F.i], g = K_GROUP[F.i] ^ (F.sd > 0 ? 1 : 0);
    if (F.air) {
      F.t += dt / 0.13; const k = Math.min(1, F.t);
      const to = want + dir * 1.2;                                      // pisa un poco adelante de donde le tocaría
      F.x = F.from + (to - F.from) * k * k * (3 - 2 * k) - s.trk; F.lift = Math.sin(Math.PI * k) * 1.6;
      if (k >= 1) { F.air = false; F.plant = F.x + s.trk; F.lift = 0; }
    } else {
      F.x = F.plant - s.trk;
      if (Math.abs(F.plant - want) > 1.3 && !anyAir(1 - g)) { F.air = true; F.t = 0; F.from = F.plant; }
      else carry++;
    }
  }
  const sink = carry < 8 ? 0.6 : 0;                                       // cuando la mitad está en el aire, el cuerpo baja un poco
  s.by = (s.by ?? 0) + (sink - (s.by ?? 0)) * Math.min(1, dt * 12);
  // las pinzas: adónde va cada mano
  const claw = [[-6.5, -2.4], [6.5, -2.4]], open = [0, 0];
  const male = c.sex === 'M' && !c.young, big = male ? (s.q * 7 % 1 < 0.5 ? 0 : 1) : -1, sb = big ? 1 : -1;   // el macho tiene una pinza grande (de un lado o del otro)
  if (pick) { const u = frac(t / 0.9 + s.q * 3), sd = u < 0.5 ? 0 : 1, k = (u % 0.5) / 0.5; claw[sd] = k < 0.5 ? [(sd ? 4 : -4), -0.6] : [(sd ? 1.2 : -1.2), -3.6]; }
  else if (chase) { claw[0] = [-5, -8.5]; claw[1] = [5, -8.5]; open[0] = open[1] = Math.sin(t * 14) > 0 ? 1 : 0; }
  else if (c.s === 'wave') { const u = frac(t / 1.6 + s.q), k = u < 0.35 ? u / 0.35 : u < 0.6 ? 1 : Math.max(0, 1 - (u - 0.6) / 0.3); claw[big] = [sb * (4.5 + 5 * Math.sin(k * Math.PI)), -2.8 - 8.5 * k]; open[big] = k > 0.8 ? 1 : 0; s.lift = k > 0.5 ? 1 : 0; }   // la sube abriéndola hacia afuera y la baja: el saludo
  else if (now(s, 'snap', t, 3, 8, 0.5) >= 0) open[0] = open[1] = Math.sin(t * 20) > 0 ? 1 : 0;
  s.cl = s.cl ?? claw.map(p => [...p]);
  for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) s.cl[k][j] += (claw[k][j] - s.cl[k][j]) * Math.min(1, dt * 16);   // con resorte
  const eye = [now(s, 'eyeL', t, 2, 6, 0.6) >= 0 ? 1 : 0, now(s, 'eyeR', t, 2, 6, 0.6) >= 0 ? 1 : 0];
  const W = 34, H = 18, ox = 17, oy = 15, by = Math.round(s.by * 2) / 2;
  const key = s.feet.map(F => Math.round(F.x) + ',' + Math.round(F.lift)).join(';') + '|' + s.cl.map(p => p.map(Math.round).join(',')).join(';') + open + eye + by;
  const img = bake(s, key, W, H, () => {
    for (const F of s.feet) {                                           // las patas (atrás las de más afuera)
      const [hx, hy] = K_HIP[F.i], x0 = ox + F.sd * hx, y0 = oy + hy + by, fx = ox + F.x, fy = oy - 0.5 - F.lift;
      const [kx, ky, ex, ey] = ik2(x0, y0, fx, fy, 3 + F.i * 0.4, 3.4 + F.i * 0.4, F.sd > 0 ? -1 : 1);
      line(x0, y0, kx, ky, K_COL.leg, 1); line(kx, ky, ex, ey, K_COL.legD, 1);
    }
    for (const [k, e] of [[-1, eye[0]], [1, eye[1]]]) {                 // los ojos en sus palitos
      const x = Math.round(ox + k * 1.4), y = Math.round(oy - 8 + by + e);
      line(x, y + 1, x, oy - 5 + by, K_COL.legD, 1); px(x, y, K_COL.eye);
    }
    voval(ox, oy - 3.4 + by, 5, 2.9, { base: K_COL.shell, back: K_COL.shellL, belly: K_COL.shellD, backAt: -0.45, bellyAt: 0.55 });   // el caparazón
    px(ox - 3, Math.round(oy - 4 + by), K_COL.shellL); px(ox + 1, Math.round(oy - 4 + by), K_COL.shellD); px(ox - 2, Math.round(oy - 4 + by), K_COL.shellD);
    R(ox - 1, Math.round(oy - 2.4 + by), 2, 1, K_COL.belly);              // la boca
    for (let k = 0; k < 2; k++) {                                       // los brazos y las pinzas
      const sd = k ? 1 : -1, x0 = ox + sd * 3.6, y0 = oy - 3.4 + by, [cx, cy] = s.cl[k], tx = ox + cx, ty = oy + cy + by * 0.5;
      const [kx, ky] = ik2(x0, y0, tx, ty, 2.4, 2.6, sd > 0 ? 1 : -1);
      line(x0, y0, kx, ky, K_COL.leg, 1); line(kx, ky, tx, ty, K_COL.leg, 1);
      if (k === big) {                                                  // la grande: el doble, más clara
        voval(tx, ty, 3, 2.1, { base: K_COL.claw, back: K_COL.shellL }, { seam: true });
        line(tx + sd * 1, ty - 1.5, tx + sd * 3.4, ty - 2.4 - open[k], K_COL.tip, 1); line(tx + sd * 1.6, ty + 0.4, tx + sd * 3.8, ty - 0.6, K_COL.tip, 1);
        continue;
      }
      voval(tx, ty, 2.1, 1.5, { base: K_COL.claw, back: K_COL.shellL });
      px(Math.round(tx + sd * 0.8), Math.round(ty - 1.2 - open[k]), K_COL.tip);   // el dedo de arriba (se abre)
      px(Math.round(tx + sd * 1.2), Math.round(ty - 0.2), K_COL.shellD);
    }
  }, K_COL.rim);
  return { img, ax: ox, ay: oy };
}

export const DEAD = () => ({ ...FROG, col: F_COL });                        // la rana muerta (dead.js)
