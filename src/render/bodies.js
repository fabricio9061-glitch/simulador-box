// Los cuerpos físicos de cada especie (ver body.js): medidas, posturas, colores y cabeza. Y lo que traduce lo que hace cada
// animal (su tarea, su estado, lo que le llamó la atención) en lo que el cuerpo intenta hacer.
// Sin borde negro: el contorno es un tono oscuro del propio pelaje; sin rayas: el jaguar lleva rosetas sueltas, al azar,
// distintas en cada uno.
import { eyeInk } from './hurt-now.js?v=885';
import { jaguarAct, jaguarMotion, jaguarPoses, foePoints, nowTick } from './jaguar-acts.js?v=885';
import { newBody, stepBody, paintBody, bodyKey, snout, rot, mix, shade, px, R, line, oval, voval, flesh, limb } from './body.js?v=885';
import { babyScaled } from './young.js?v=885';
import { hugs, motion, bake, now, blink, clamp } from './rig-kit.js?v=885';
import { dozing } from '../world/critter-mind.js';
import { embraced, hangs, teeth, critterGesture, fitBlow, joltPose, takeBlow } from './gestures.js?v=885';

const DOWN = Math.PI / 2;
// ---------------------------------------------------------------- lobo
export const W_TAIL = { rest: [2.25, 2.0, 1.85, 1.8, 1.8], run: [2.75, 2.75, 2.7, 2.6, 2.5], stalk: [2.75, 2.7, 2.6, 2.55, 2.5], tuck: [1.9, 1.45, 1.1, 0.9, 0.8],
  lie: [2.6, 2.9, 3.1, 3.2, 3.3], curl: [2.2, 1.4, 0.5, 0.1, 0.0], up: [2.5, 2.35, 2.25, 2.2, 2.2] };
export function wolfPal(color) {
  const base = color ?? '#8a8a8c';
  return { base, back: shade(base, 0.72), belly: mix(base, '#e8e0cf', 0.55), under: mix(base, '#e8e0cf', 0.35), far: shade(base, 0.78), near: mix(base, '#e8e0cf', 0.18),
    paw: mix(base, '#e8e0cf', 0.4), farPaw: shade(base, 0.7), muzzle: mix(base, '#efe7d6', 0.6), dark: shade(base, 0.42), rim: shade(base, 0.38) };
}
export const WOLF = {
  hipX: -6, shX: 6, hipH: 8.6, shH: 9.2, r: [3.3, 3.2, 3.7, 4.2], neck: [2, -3], neckR: 2.4, headR: 2.6,
  legs: [{ x: -6, front: false, near: false, dx: 0.5, dy: 1, a: 3.7, b: 3.7, c: 2.4 }, { x: -6.5, front: false, near: true, dx: -0.5, dy: 1, a: 3.7, b: 3.7, c: 2.4 },
    { x: 6.5, front: true, near: false, dx: 0.5, dy: 1.5, a: 3.8, b: 3.8, c: 1.8 }, { x: 6, front: true, near: true, dx: -0.5, dy: 1.5, a: 3.8, b: 3.8, c: 1.8 }],
  gaits: { walk: { duty: 0.6, offs: [0, 0.5, 0.5, 0], stride: 5, lift: 1.4, bob: 0.6 }, stalk: { duty: 0.8, offs: [0, 0.5, 0.25, 0.75], stride: 2.5, lift: 1, bob: 0 },
    run: { duty: 0.4, offs: [0, 0.1, 0.5, 0.6], stride: 11, lift: 3, bob: 1.3, beats: 1, flex: 2, rock: 1.2 } },
  tail: { root: [-2.8, -1.6], n: 5, len: 1.7, w: [3, 3, 3, 2, 2], rest: W_TAIL.rest, k: 8, grav: 40, col: (i, n) => (i === n ? '#4a4540' : null) },
  pose: {
    stand: { h: 1, f: 1, head: [2, -2], snout: 0.15 },
    walk: { h: 1, f: 1, head: [3, -1], snout: 0.2 },
    run: { h: 0.8, f: 0.78, head: [4, 1], snout: 0.12, tail: W_TAIL.run, fast: true },
    flee: { h: 0.8, f: 0.78, head: [4, 1], snout: 0.12, tail: W_TAIL.tuck, fast: true },
    stalk: { h: 0.72, f: 0.66, head: [4, 2], snout: 0.3, sag: 0.6, tail: W_TAIL.stalk },
    alert: { h: 1, f: 1.06, head: [1, -4], snout: -0.05, tail: W_TAIL.up },
    sniff: { h: 1, f: 0.95, fx: [0, 1], head: [3, 8], snout: 1.15, ground: true },
    eat: { h: 0.95, f: 0.8, fx: [0, 2.5], head: [4, 9], snout: 1.0, ground: true, tail: W_TAIL.stalk },
    dig: { h: 1, f: 0.8, fx: [0, 2], head: [4, 8], snout: 1.1, ground: true, legs: 'dig', tail: W_TAIL.up },
    drink: { h: 0.95, f: 0.78, fx: [0, 2.5], head: [4, 9], snout: 1.25, ground: true },
    bite: { h: 0.9, f: 0.85, head: [5, 0], snout: 0.15, fast: true, tail: W_TAIL.stalk },
    lie: { h: 0.3, f: 0.36, legs: 'fold', fx: [2, 4], head: [1, -1], snout: 0.15, tail: W_TAIL.lie },
    sleep: { h: 0.4, f: 0.28, legs: 'fold', fx: [2, 5], head: [4.5, 20], snout: 0.12, ground: true, sag: -0.6, tail: W_TAIL.curl, tailFront: true },
    swim: { h: 0.55, f: 0.6, legs: 'paddle', head: [2, -3], snout: 0.05, tail: W_TAIL.run },
  },
};
export const WOLF_MODE = { sleep: 'sleep', lie: 'lie', hes: 'alert', flee: 'flee', alert: 'alert', stare: 'alert', chase: 'run', stalk: 'stalk', tear: 'eat', bite: 'bite',
  walk: 'walk', run: 'run', drink: 'drink', dig: 'dig', graze: 'sniff', root: 'sniff', sniff: 'sniff', track: 'sniff', air: 'alert', idle: 'stand', eat: 'eat', butt: 'bite', peck: 'stand' };

// medidas de una cría (más chica, con la cabeza grande para su cuerpo)
const SCALED = new Map();
export function scaled(P, k, key) {
  if (k === 1) return P;
  const id = key + k;
  let Q = SCALED.get(id);
  if (Q) return Q;
  const m = v => v * k, hk = Math.sqrt(k);
  Q = { ...P, hipX: m(P.hipX), shX: m(P.shX), hipH: m(P.hipH), shH: m(P.shH), r: P.r.map(m), neck: P.neck.map(m), neckR: P.neckR * hk, headR: P.headR * hk,
    legs: P.legs.map(L => ({ ...L, x: m(L.x), dx: m(L.dx), dy: m(L.dy), a: m(L.a), b: m(L.b), c: m(L.c), w: Math.max(1, Math.round((L.w ?? 2) * k)) })),
    gaits: Object.fromEntries(Object.entries(P.gaits).map(([n, G]) => [n, { ...G, stride: m(G.stride), lift: m(G.lift), flex: G.flex && m(G.flex) }])),
    tail: { ...P.tail, root: P.tail.root.map(m), len: m(P.tail.len), w: P.tail.w.map(w => Math.max(1, Math.round(w * k))) },
    pose: Object.fromEntries(Object.entries(P.pose).map(([n, p]) => [n, { ...p, head: p.head.map(m), fx: p.fx?.map(m) }])), k: hk };
  SCALED.set(id, Q);
  return Q;
}

// Lo que mira: de a ratos a un lado, arriba o abajo (el nervioso más seguido); si algo lo alarmó, la cabeza alta hacia eso.
export function lookOf(s, t, mode, nerv = 0.5) {
  if (mode === 'alert') return [0, -1, -0.15];
  if (mode !== 'stand' && mode !== 'walk' && mode !== 'lie') return [0, 0, 0];
  if (t >= (s.lookAt ?? 0)) {
    const O = [[0, 0, 0], [0, 0, 0], [1, -1, -0.1], [-1, -1, -0.2], [1, 1, 0.35], [0, -2, -0.25]];
    s.look = O[Math.floor(Math.random() * O.length)];
    s.lookAt = t + (1 + Math.random() * 3.5) / (0.45 + nerv);
  }
  return s.look ?? [0, 0, 0];
}

// ---------------------------------------------------------------- jaguar
const J_TAIL = { rest: [2.75, 2.15, 1.85, 1.65, 1.45, 1.0, 0.5], run: [2.95, 2.85, 2.8, 2.9, 3.3, 3.8, 4.2], stalk: [2.95, 2.9, 2.85, 2.8, 2.7, 2.5, 2.2],
  lie: [2.6, 2.9, 3.05, 3.15, 3.4, 3.8, 4.3], hang: [2.4, DOWN, DOWN, DOWN, DOWN, 1.4, 1.2], trunk: [3.0, 3.1, 3.2, 3.2, 3.15, 3.0, 2.8], sleep: [2.5, 2.2, 1.6, 0.9, 0.3, 0.1, 0.0] };
const J_COL = { base: '#dca040', back: '#cc8c34', belly: '#f3e4c0', bellyAt: 0.62, spot: '#4a2e1c', far: '#a87434', near: '#dca040', paw: '#f0dcb0', farPaw: '#8e6636',
  muzzle: '#f6ead0', dark: '#3d2618', rim: '#5b3a18', claw: '#fbf6e8', ring: '#b8782e' };
function jagSpots(seed) {                                                // rosetas sueltas, al azar, propias de cada uno
  let r = Math.floor(seed * 1e6) || 7;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const S = [];                                                          // en dos hileras corridas y desparejas: nunca se tocan ni parecen rayas
  for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) if (rnd() > 0.08) S.push([0.8 + i * 3.7 + j * 1.8 + (rnd() - 0.5) * 0.9, -0.66 + j * 0.84 + (rnd() - 0.5) * 0.12, 1.3 + rnd() * 0.8, J_COL.ring]);
  return S;
}
function jagHead(B, P, x, y, a) {
  const c = P.col, g = B.gape, back = B.mode === 'run' || B.mode === 'leap' || B.mode === 'stalk', at = (u, v) => { const [p, q] = rot(a * 0.5, u, v); return [Math.round(x + p - 0.5), Math.round(y + q - 0.5)]; };
  const [ex, ey] = rot(a * 0.4, -1.6, -2.1);
  if (!B.flat) voval(x + ex + 2.6, y + ey - 0.3, 1.1, 1.1, c.far);       // la oreja del otro lado
  if (g > 0.15) snout(x + 0.5, y + 1.4, a + g * 0.75, 2.8, 2, 1.6, c.belly, -0.3);
  voval(x, y, 3.2, 2.8, { base: c.base, back: c.base, belly: c.belly, bellyAt: 0.45 }, { seam: true });
  const tip = snout(x + 1.3, y + 0.6, a - g * 0.3, 2.6, 3.2, 2.6, c.muzzle);   // hocico corto y ancho
  const [nx, ny] = rot(a, 0.8, -0.9); px(Math.round(tip[0] + nx - 0.5), Math.round(tip[1] + ny - 0.5), '#8a4a42');
  if (g > 0.15) { const m = rot(a + g * 0.2, 2.8, 1.2); px(Math.round(x + m[0]), Math.round(y + m[1]), '#7a2a24'); px(Math.round(x + m[0] + 1), Math.round(y + m[1] - 1), '#f4f1ea'); }
  for (const [u, v] of [[-1.6, -0.4], [-0.2, -1.8], [-2, 1.2], [0.2, 1.4]]) px(...at(u, v), c.dark);   // pintitas de la cara
  if (B.flat) voval(x + ex - 1.2, y + ey + 0.9, 1.5, 0.8, c.back);         // aplastadas contra la nuca: enojado
  else voval(x + ex - (back ? 0.8 : 0), y + ey, 1.3, 1.3, c.back), px(Math.round(x + ex - (back ? 0.8 : 0) - 0.4), Math.round(y + ey - 0.2), c.dark);   // orejas redondas
  const [ix, iy] = at(1.5, -0.4);
  if (B.shut) R(ix - 1, iy, 2, 1, c.dark); else { px(ix - 1, iy, eyeInk('#f0d050')); px(ix, iy, eyeInk('#1d1712')); }
}
// Las manchas que siguen por la paleta, el muslo y el cuello.
function jagMarks(B, P) {
  const c = P.col, k = P.legs[0].a / 3.1, dot = (x, y) => px(Math.round(x - 0.5), Math.round(y - 0.5), c.dark);
  B.legs.forEach((L, i) => { const J = P.legs[i]; if (!J.near) return; const [x, y] = L.top, dx = L.fx - x, dy = L.fy - y; dot(x + dx * 0.12 - 1.4 * k, y + dy * 0.14); dot(x + dx * 0.3 + 1 * k, y + dy * 0.34); if (k > 0.8) { dot(x + dx * 0.5 - 0.8, y + dy * 0.52); } });
  const [sx, sy] = B.spine[3], [hx, hy] = B.nb; dot(sx + (hx - sx) * 0.5 - 0.5, sy + (hy - sy) * 0.5 - 1.2 * k); dot(hx, hy + 1.2 * k);
}
const JAG = {
  hipX: -6.5, shX: 6, hipH: 8.6, shH: 8.8, r: [3.8, 3.4, 3.8, 4.1], bk: [0.04, 0.1, 0, 0.02], neck: [2, -2.5], neckR: 2.9, headR: 2.7, neckCol: { bellyAt: 0.5 }, fur: { n: 0.12, s: 2 },
  legs: [{ x: -6, front: false, near: false, dx: 0.5, dy: 1.5, a: 3.1, b: 3.3, c: 2.2, m: 5, paw: 3, w: 3, w2: 2 }, { x: -6.5, front: false, near: true, dx: -0.5, dy: 1.5, a: 3.1, b: 3.3, c: 2.2, m: 5, paw: 3, w: 3, w2: 2 },
    { x: 6.5, front: true, near: false, dx: 0.5, dy: 2, a: 3.2, b: 3.2, c: 1.6, paw: 3, m: 4, w: 3, w2: 2 }, { x: 6, front: true, near: true, dx: -0.5, dy: 2, a: 3.2, b: 3.2, c: 1.6, paw: 3, m: 4, w: 3, w2: 2 }],
  gaits: { walk: { duty: 0.65, offs: [0, 0.5, 0.25, 0.75], stride: 5, lift: 1.3, bob: 0.5 }, stalk: { duty: 0.82, offs: [0, 0.5, 0.25, 0.75], stride: 2.4, lift: 0.9, bob: 0 },
    run: { duty: 0.38, offs: [0, 0.12, 0.5, 0.62], stride: 12, lift: 3, bob: 1.4, beats: 1, flex: 2.4, rock: 1.3 },
    climb: { duty: 0.58, offs: [0, 0.14, 0.5, 0.64], stride: 4, lift: 1.7, bob: 0.7, beats: 1, flex: 1.5 },   // tronco arriba: las manos agarran, las patas de atrás empujan
    back: { duty: 0.7, offs: [0, 0.5, 0.25, 0.75], stride: 2.6, lift: 1.2, bob: 0.3 } },   // tronco abajo, de cola: una pata por vez
  tail: { root: [-3, -1.6], n: 7, len: 2.1, w: [2, 2, 2, 2, 2, 2, 2], rest: J_TAIL.rest, k: 6, grav: 30, col: (i, n) => (i === n || i === n - 2 ? J_COL.dark : J_COL.base) },
  pose: {
    stand: { h: 1, f: 1, head: [2, -1], snout: 0.15 },
    walk: { h: 0.97, f: 0.95, head: [3, 0], snout: 0.2 },                  // camina con la cabeza más baja que la cruz
    track: { h: 0.94, f: 0.88, head: [4, 5], snout: 0.85 },                // siguiendo un rastro: la nariz cerca del suelo
    run: { h: 0.8, f: 0.78, head: [4, 1], snout: 0.1, tail: J_TAIL.run, fast: true },
    stalk: { h: 0.6, f: 0.68, head: [4, 1.5], snout: 0.05, sag: 0.8, tail: J_TAIL.stalk },   // agachado, la cruz arriba, la cabeza en línea
    alert: { h: 1, f: 1.05, head: [1, -3], snout: 0, tail: J_TAIL.rest },
    leap: { h: 1, f: 1, legs: 'leap', head: [4, -1], snout: 0.05, tail: J_TAIL.run, fast: true },
    eat: { h: 0.3, f: 0.5, legs: 'fold', fx: [2, 4], head: [4, 6], snout: 0.85, ground: true, tail: J_TAIL.lie },   // echado sobre la presa, desgarra con el cuello
    lie: { h: 0.28, f: 0.34, legs: 'fold', fx: [2, 5], head: [1, -1], snout: 0.15, tail: J_TAIL.lie },
    sleep: { h: 0.24, f: 0.25, legs: 'fold', fx: [2, 5], head: [2, 4.5], snout: 0.6, sag: -1.2, tail: J_TAIL.sleep, tailFront: true },
    branch: { h: 0.3, f: 0.34, legs: 'drape', head: [2, 0], snout: 0.2, tail: J_TAIL.hang },   // panza abajo en la rama, las patas a los costados
    nap: { h: 0.26, f: 0.26, legs: 'drape', head: [2.5, 2.4], snout: 0.35, tail: J_TAIL.hang },   // dormido, con el mentón apoyado en la rama
    climb: { h: 0.68, f: 0.74, fx: [1.5, 1.5], head: [2.5, -1.6], snout: -0.05, tail: J_TAIL.trunk, fast: true },   // abrazado al tronco
    back: { h: 0.62, f: 0.72, fx: [1, 1], head: [1.5, -2], snout: 0.45, tail: J_TAIL.trunk },   // bajando de cola: mira para abajo
    haul: { h: 0.55, f: 0.6, fx: [2, 1], head: [3, -1], snout: 0.05, tail: J_TAIL.hang },   // pasando el cuerpo del tronco a la rama
    gather: { h: 0.5, f: 0.66, fx: [2.5, 0], head: [1.5, -3.2], snout: -0.55, tail: J_TAIL.stalk },   // midiendo el salto: el anca abajo, la vista arriba
    land: { h: 0.72, f: 0.52, fx: [2, 1.5], head: [3.5, 0.5], snout: 0.2, tail: J_TAIL.run, fast: true },   // cae sobre las manos y afloja
    rear: { h: 0.95, f: 1.75, dx: [1.5, -6], legs: 'rear', hand: [4, -3], head: [1.5, -2.5], snout: -0.35, tail: J_TAIL.rest },   // en dos patas contra un tronco, rasguñando
  },
  head: jagHead,
};
Object.assign(JAG.pose, jaguarPoses(J_TAIL));
export function jaguarBody(c, s, t, o) {
  const k = c.young ? 0.55 : 1, P0 = c.young ? babyScaled(JAG, k, 'jag') : JAG;   // el cachorro: cabezón, patón y corto
  if (!s.body || s.k !== k) { s.body = newBody(P0); s.k = k; s.spots = jagSpots(s.q); }
  if (!s.P || s.P.src !== P0) s.P = { ...P0, col: J_COL, spots: s.spots.map(([u, v, r, cc]) => [u * k, v, r * k, cc]), src: P0 };
  const P = s.P, B = s.body, st = c.s, moving = s.v > 0.04 || Math.abs(s.vz) > 0.04, z = s.z;
  let mode = 'stand', want = 0, step = s.step, v = s.v * 32;            // want: la inclinación del cuerpo (la cabeza arriba si es negativa)
  const cp = c.cp ?? null, up = z > 0.3;
  if (cp && cp !== 'go') {                                               // en el tronco (world/cat-climb.js): cada etapa, su postura
    const rise = s.vz * s.dt * 32;
    if (cp === 'set') mode = 'gather';
    else if (cp === 'jump') { mode = 'leap'; want = -1.25; }
    else if (cp === 'up') { mode = 'climb'; want = -1.42; step = Math.max(0, rise); v = 20; }
    else if (cp === 'on') { mode = 'haul'; want = c.cn < 4 ? -1.0 : 0; }
    else if (cp === 'off') { mode = c.cn < 5 ? 'haul' : 'back'; want = c.cn < 5 ? -0.35 : -1.3; step = -s.step * 1.08; v = 20; }
    else if (cp === 'back') { mode = 'back'; want = -1.42; step = Math.min(0, rise); v = 20; }
    else if (cp === 'leap') { mode = 'leap'; want = c.cn < 3 ? -0.5 : 0.45; }
    else mode = 'land';
    step /= 1.08;                                                        // (el jaguar se dibuja a 1,08: así las garras no resbalan)
  } else if (up && st === 'eat') mode = 'branch';
  else if (st === 'rest' || st === 'hide') mode = c.wk === false && st === 'rest' ? up ? 'nap' : 'sleep' : up ? 'branch' : 'lie';   // wk: despierto o dormido de verdad (world/critter-mind.js)
  else if (st === 'eat') mode = 'eat';
  else if (st === 'rake' && !moving) mode = 'rear';
  else if (st === 'pounce') mode = z > 0.12 || s.vz > 0.2 ? 'leap' : 'run';
  else if (st === 'stalk' || st === 'drag') mode = 'stalk';             // (arrastrando la presa: agachado, tirando)
  else if (moving) mode = s.v > 2.2 ? 'run' : 'walk';
  const T = nowTick(o), spo = up || cp ? null : c.spo;                                   // por la comida (ai/spoils.js): se planta y gruñe, tira zarpazos, o espera echado
  if (spo?.st === 'wait') mode = 'lie';
  const act = up || cp || c.young ? null : jaguarAct(c, s.v, T); let L = act && jaguarMotion(act[0], act[1], P, k, foePoints(spo, o), t, s.q, spo?.reel === spo?.hitAt);
  if (s.mood === 'freeze' || s.mood === 'hes' || (s.att && mode === 'stand')) mode = mode === 'stand' || mode === 'walk' ? 'alert' : mode;
  if (s.mood === 'sniff' && mode === 'stand') mode = 'eat';
  if (s.mood === 'air' && (mode === 'stand' || mode === 'walk')) mode = 'alert';   // oliendo el viento: la cabeza en alto
  if (c.trk && mode === 'walk' && P.pose.track) mode = 'track';
  if (L) { mode = act[0]; const u = act[1]; if (o?.foe?.tall && u != null) L = fitBlow(L, act[0], P, u, o.foe, P.pose[mode], Math.round(T - u), t); }   // contra uno más bajo o más alto, el golpe va a donde está
  const face = c.face ?? 1;
  if (s.face !== face) { s.face = face; B.legs.forEach((L, i) => { L.plant = B.trk + P.legs[i].x; L.air = false; }); }
  s.tl2 = (s.tl2 ?? 0) + (want - (s.tl2 ?? 0)) * Math.min(1, s.dt * (cp === 'jump' || cp === 'leap' ? 13 : 8));   // el cuerpo gira de a poco, no de golpe
  const tilt = Math.abs(s.tl2) < 0.03 ? 0 : Math.round(s.tl2 * 40) / 40;
  let gape = 0, tear = 0;
  if (L) { gape = L.gape; if (L.lash) B.swish = L.lash; }
  else if (up && st === 'eat' && !cp) { tear = Math.max(0, Math.sin(t * 4 + s.q * 5)); gape = tear > 0.4 ? 0.5 : 0.1; }
  else if (mode === 'leap' && st === 'pounce') gape = 1;
  else if (mode === 'rear') tear = Math.sin(t * 6 + s.q * 5) > 0 ? 1 : 0;
  else if (mode === 'eat') { tear = Math.max(0, Math.sin(t * 4 + s.q * 5)); gape = tear > 0.4 ? 0.5 : 0.1; }
  else if (mode === 'lie' && now(s, 'yawn', t, 14, 34, 1.4) >= 0) gape = 1;
  if ((mode === 'stand' || mode === 'walk' || mode === 'branch') && t >= (s.swishAt ?? 0)) { B.swish = (Math.random() - 0.5) * 1.4; s.swishAt = t + 1.5 + Math.random() * 4; }
  if (mode === 'stalk' && Math.sin(t * 9 + s.q * 5) > 0.5) B.swish = 0.5;   // la punta de la cola tiembla
  const look = L ? [0, 0, 0] : s.att?.behind ? [-1, -1, -0.3] : lookOf(s, t, mode === 'branch' && st !== 'eat' ? 'lie' : mode);
  const hurt = up || cp ? null : takeBlow(P, o?.hurt, o?.blow, moving); if (hurt) gape = Math.max(gape, hurt.gape);   // le acaban de pegar (gestures.js)
  B.flat = !!L?.flat || !!hurt; B.strike = L?.strike ?? null;
  stepBody(B, P, { mode, step, v: v / k, back: cp === 'back' || cp === 'off', run: mode === 'run', slope: up || (cp && cp !== 'go') ? 0 : o?.slope ?? 0, look: look.map(v => v * k), gape, tear, tilt, perch: up, z: L?.z ?? 0, reach: hurt?.down ? null : L?.reach, pose: hurt ? joltPose(P.pose[mode] ?? P.pose.stand, L?.pose, hurt) : L?.pose }, s.dt);
  B.shut = !!hurt?.shut || mode === 'sleep' || mode === 'nap' || blink(s, t, 2, 6);
  if (L?.tall) s.tallU = t + 0.8;
  const high = mode === 'rear' || (s.tallU ?? 0) > t && !up && !cp, W = L ? 66 : 50, H = high ? 42 : 34, ox = L ? 30 : 25, oy = high ? 40 : up || cp ? 19 : 32;   // en el árbol, lugar para la cola que cuelga
  const key = bodyKey(B) + (B.shut ? 1 : 0) + mode;
  hugs(hurt?.down ? null : embraced(L, act?.[0], o?.foe));
  const img = bake(s, key, W, H, () => {
    paintBody(B, P, ox, oy, { over: () => { jagMarks(B, P); if (mode === 'eat' || mode === 'skull' && c.meal == null) prey(B, ox, oy); } });
  }, J_COL.rim);
  return { img, ax: ox, ay: oy, tilt };
}
function prey(B, ox, oy) {                                                // lo que come, en el suelo, entre las manos
  const x = Math.round(B.head[0] + 1), y = -1;
  R(ox + x - 3, oy + y - 1, 7, 2, '#7a3a2a'); R(ox + x - 2, oy + y - 1, 4, 1, '#b5523e'); px(ox + x + 2, oy + y, '#e8dcc0');
}

// ---------------------------------------------------------------- cocodrilo
const C_TAIL = { rest: [3.14, 3.14, 3.14, 3.14, 3.14, 3.14, 3.14, 3.14], swim: [3.1, 3.12, 3.14, 3.16, 3.14, 3.12, 3.14, 3.16], curl: [3.0, 2.8, 2.5, 2.2, 2.0, 1.8, 1.7, 1.6] };
const C_COL = { base: '#69753c', back: '#566232', belly: '#c4bc82', far: '#4a5630', near: '#69753c', paw: '#4b5530', farPaw: '#3d4626',
  muzzle: '#69753c', jaw: '#d8cc94', jawWet: '#7c8650', scute: '#3c4626', scuteL: '#94a058', spot: '#505c30', eye: '#ecc83a', rim: '#2c3320', bellyAt: 0.55 };
const C_YOUNG = { ...C_COL, base: '#6e6a34', back: '#3e3e1e', near: '#7a7640', scute: '#d8c048', band: '#c8b040', jaw: '#e0d6a0', eye: '#e8d040', rim: '#2c2c16' };
function caimanHead(B, P, x, y, a) {
  const c = P.col, g = B.gape, jaw = B.wet && g < 0.2 ? c.jawWet : c.jaw;   // en el agua, con la boca cerrada, la mandíbula clara casi no se ve
  const sl = P.baby ? 0.62 : 1;                                          // el cocodrilito: hocico corto y ojo grande
  voval(x, y, 3, 2.1, { base: c.base, belly: jaw, bellyAt: 0.55 }, { seam: true });
  const lo = snout(x + 0.4, y + 1.3, a + g * 0.35, 7.2 * sl, 2, 1.2, jaw, 0.1);   // la mandíbula, clara
  if (g > 0.2) {                                                          // la boca abierta: rosada adentro, con los dientes
    snout(x + 1, y + 0.4, a + g * 0.1, 5.4 * sl, 1.6, 1, '#d08a7c');
    for (let k = 2; k <= 6 * sl; k += 2) { const p = rot(a + g * 0.35, k, -0.6); px(Math.round(x + 0.5 + p[0]), Math.round(y + 0.6 + p[1]), '#fbf6e4'); const q = rot(a - g * 0.45, k + 0.6, 1.2); px(Math.round(x + 0.5 + q[0]), Math.round(y - 0.4 + q[1]), '#fbf6e4'); }
  }
  const ua = a - g * 0.45, up = snout(x + 0.8, y - 0.2, ua, 7.4 * sl, 2.8, 1.8, c.base);   // el hocico largo y chato
  if (g <= 0.2) for (const k of [3, 5, 6.6]) { const q = rot(ua, k * sl + 0.8, 1.2); px(Math.round(x + q[0]), Math.round(y + q[1] - 0.4), '#f6efd2'); }   // los dientes que asoman con la boca cerrada
  px(Math.round(up[0] - 0.5), Math.round(up[1] - 1.4), c.scuteL ?? c.back); px(Math.round(up[0] + 0.4), Math.round(up[1] - 0.6), c.scute);   // la nariz, arriba en la punta
  px(Math.round(lo[0]), Math.round(lo[1]), jaw);
  voval(x + 0.2, y - 1.6, P.baby ? 1.7 : 1.5, P.baby ? 1.4 : 1.2, c.back);   // el ojo, en una loma arriba de la cabeza
  if (B.shut) px(Math.round(x + 0.3), Math.round(y - 2), c.scute);
  else { px(Math.round(x + 0.2), Math.round(y - 2), eyeInk(c.eye)); px(Math.round(x + 1.2), Math.round(y - 2), eyeInk('#1a160e')); }
}
caimanHead.snout = [0.8, 0, 7.4]; jagHead.snout = [0.4, 0.4, 3.8];         // hasta dónde llega la boca (gestures.js)
const CAI = {
  hipX: -9, shX: 5, hipH: 4.4, shH: 4.4, fur: { n: 0.3, s: 1.3 }, r: [3, 3.4, 3.4, 2.9], neck: [2.4, -0.4], neckR: 2.2, headR: 1.8,
  legs: [{ x: -8, front: false, near: false, dx: 0.5, dy: 0.5, a: 2.4, b: 2.4, c: 1.2, w: 2, w2: 2 }, { x: -8.5, front: false, near: true, dx: -0.5, dy: 0.5, a: 2.4, b: 2.4, c: 1.2, w: 2, w2: 2 },
    { x: 5.5, front: true, near: false, dx: 0.5, dy: 0.8, a: 2.3, b: 2.3, c: 1, w: 2, w2: 2 }, { x: 5, front: true, near: true, dx: -0.5, dy: 0.8, a: 2.3, b: 2.3, c: 1, w: 2, w2: 2 }],
  gaits: { walk: { duty: 0.72, offs: [0, 0.5, 0.25, 0.75], stride: 3.5, lift: 0.9, bob: 0.3 }, run: { duty: 0.55, offs: [0, 0.5, 0.5, 0], stride: 5.5, lift: 1.2, bob: 0.4 } },
  tail: { root: [-2, -0.6], n: 8, len: 2.3, w: [5, 4, 4, 3, 3, 2, 2, 1], rest: C_TAIL.rest, k: 3, grav: 60, damp: 0.8, wave: 0.35,
    col: () => C_COL.base },
  pose: {
    stand: { h: 1, f: 1, head: [3, 0.6], snout: 0.03 },
    walk: { h: 1.05, f: 1.05, head: [3, 0.6], snout: 0.03 },              // camina con la panza levantada
    run: { h: 1.1, f: 1.1, head: [3, 0.4], snout: 0, fast: true },
    bask: { h: 0.62, f: 0.68, legs: 'fold', fx: [0, 1.5], head: [3, 1.6], snout: -0.05, tail: C_TAIL.rest },   // echado al sol, la panza en el suelo
    eat: { h: 0.75, f: 0.8, head: [3.5, 0.6], snout: -0.1, fast: true },
    lunge: { h: 1.05, f: 1.15, head: [6, -1], snout: -0.15, fast: true },
    swim: { h: 1, f: 1, legs: 'tuck', head: [3, -0.2], snout: 0, tail: C_TAIL.swim },     // nada con las patas pegadas y la cola
    float: { h: 1, f: 1, legs: 'paddle', head: [3, -0.3], snout: 0, tail: C_TAIL.swim },
    nest: { h: 0.62, f: 0.68, legs: 'fold', fx: [0, 1], head: [3, 1.6], snout: 0, tail: C_TAIL.curl },
  },
  head: caimanHead,
};
// las escamas del lomo: una fila de escudos que siguen la columna y la cola
function scutes(B, P) {
  const S = B.spine, c = P.col, T = B.tail;
  for (let k = 0, n = 0; k < S.length - 1; k++) {                         // escudos: uno sí, uno no, con el filo claro
    const [ax, ay] = S[k], [bx, by] = S[k + 1], m = Math.ceil(Math.hypot(bx - ax, by - ay));
    for (let i = 0; i < m; i++, n++) {
      const f = i / m, r = P.r[k] + (P.r[k + 1] - P.r[k]) * f, x = Math.round(ax + (bx - ax) * f), y = Math.round(ay + (by - ay) * f - r - 0.1);
      if (n % 3 === 0) { px(x, y - 1, c.scute); px(x, y, c.scuteL ?? c.base); } else if (n % 3 === 1) px(x, y, c.scute);
      if (n % 4 === 2) px(x, y + 2, c.scute);
    }
  }
  for (let i = 1; i < T.length - 1; i++) { const w = P.tail.w[i - 1] ?? 1, x = Math.round(T[i].x), y = Math.round(T[i].y - w / 2 - 0.6); px(x, y, c.scute); if (i < 6) px(x + 1, y, c.scuteL ?? c.base); if (w > 2) px(x, y + 2, c.spot ?? c.scute); }   // la cresta de la cola
  if (P.baby) for (let i = 1; i < T.length; i += 2) { const w = P.tail.w[i - 1] ?? 1; for (let j = 0; j < w; j++) px(Math.round(T[i].x), Math.round(T[i].y - w / 2 + j), c.band); }   // las bandas amarillas de la cola
}
export function caimanBody(c, s, t, o) {
  const wet = !!o?.wet, P0 = CAI;
  if (!s.body) s.body = newBody(P0);
  if (!s.P) s.P = c.young ? { ...P0, col: C_YOUNG, baby: true, headR: P0.headR * 1.2 } : { ...P0, col: C_COL };   // el cocodrilito: amarillento con bandas oscuras
  const P = s.P, B = s.body, st = c.s, moving = (s.v ?? 0) > 0.003;
  let mode;
  if (wet) mode = st === 'lunge' || st === 'eat' ? (st === 'lunge' ? 'lunge' : 'eat') : moving ? 'swim' : 'float';
  else mode = st === 'bask' ? 'bask' : st === 'nest' ? 'nest' : st === 'lunge' ? 'lunge' : st === 'eat' ? 'eat' : moving ? (s.v > 0.9 ? 'run' : 'walk') : 'stand';
  const face = c.face ?? 1;
  if (s.face !== face) { s.face = face; B.legs.forEach((L, i) => { L.plant = B.trk + P.legs[i].x; L.air = false; }); }
  let gape = 0, tear = 0;
  if (c.spo) { mode = c.spo.hit ? 'lunge' : wet ? 'float' : 'stand'; gape = 0.9; }   // defiende su comida: las fauces abiertas de par en par (ai/spoils.js)
  else if (st === 'lunge') gape = 1;
  else if (st === 'drag') gape = 0.3;                                    // con la presa apretada entre los dientes
  else if (st === 'bask') gape = !dozing(c) && Math.sin(t * 0.18 + s.q * 6) > 0.1 ? 0.8 : 0;   // al sol, con la boca abierta (así se refresca)
  else if (st === 'eat') { gape = Math.sin(t * 5 + s.q * 3) > 0.2 ? 0.8 : 0.1; tear = Math.sin(t * 5 + s.q * 3); }
  const L = wet || c.young ? null : critterGesture(s, P, o, t); if (L) { mode = moving ? mode : 'stand'; gape = L.gape; }   // en tierra tira el tarascón o se prende y tironea
  const look = mode === 'eat' ? [0, 0, tear * 0.25] : [0, 0, 0];         // comiendo: sacude la cabeza
  const hurt = wet ? null : takeBlow(P, o?.hurt, o?.blow, moving); if (hurt) { gape = Math.max(gape, hurt.gape); s.bigU = t + 0.6; }
  stepBody(B, P, { mode, step: s.step, v: s.v * 32, run: mode === 'run', slope: wet ? 0 : o?.slope ?? 0, look, gape, wet, reach: hurt?.down ? null : L?.reach, pose: hurt ? joltPose(P.pose[mode] ?? P.pose.stand, L?.pose, hurt) : L?.pose }, s.dt);
  B.shut = !!hurt?.shut || blink(s, t, 3, 10) || dozing(c) && now(s, 'eye', t, 5, 12, 3) < 0; B.wet = wet; if (L) s.bigU = t + 0.6;
  const big = (s.bigU ?? 0) > t, W = big ? 84 : 64, H = big ? 30 : 17, ox = 34, oy = H - 2;
  const key = bodyKey(B) + (B.shut ? 1 : 0) + (wet ? 'w' : '');
  hugs(hurt?.down || !L ? null : embraced(L, null, o?.foe), teeth(B, P, L));
  const img = bake(s, key, W, H, () => paintBody(B, P, ox, oy, { over: () => scutes(B, P) }), C_COL.rim); hangs(img, B, P, L, ox, oy);
  const tip = B.head[0] + Math.cos(B.ha) * 8;
  // en el agua: la línea del agua pasa a la altura del lomo (afuera quedan los ojos, la nariz y los escudos)
  return wet ? { img, ax: ox, ay: oy - 4, water: true, nose: ox + Math.round(tip) } : { img, ax: ox, ay: oy };
}

// ---------------------------------------------------------------- oso hormiguero
// Bajo y largo, con el hocico en tubo, la cola enorme y peluda que barre atrás, y la franja negra con borde blanco que le
// cruza el hombro. Camina sobre los nudillos (las manos dobladas, para no gastar las garras), barriendo el suelo con el
// hocico; en el hormiguero rasca con una mano una y otra vez y mete el hocico sacando la lengua; duerme tapado con la cola.
const A_TAIL = { rest: [2.75, 2.85, 2.95, 3.05, 3.1, 3.15], run: [2.9, 2.95, 3.0, 3.05, 3.1, 3.1], curl: [2.3, 1.6, 0.8, 0.3, 0.0, -0.2] };
const A_COL = { base: '#94826e', back: '#766656', belly: '#6a5a4c', far: '#5c4e44', near: '#94826e', limb: '#e2d8c6', limb2: '#e2d8c6', sock: '#4a3c36', farSock: '#3a302c', paw: '#2e2624', farPaw: '#241e1e', muzzle: '#86766a', dark: '#2c2426', rim: '#3e352c', fur: '#5e4e44', white: '#f2ead8' };
function antHead(B, P, x, y, a) {
  const c = P.col;
  voval(x, y, 2.1, 1.9, c.base, { seam: true });
  const tip = snout(x + 1, y + 0.2, a, P.baby ? 4 : 6.8, 2.2, 1.2, c.muzzle);   // el hocico en tubo
  px(Math.round(tip[0]), Math.round(tip[1]), c.dark);
  voval(x - 1, y - 1.7, 1.2, 1.1, c.back);                                 // la orejita
  if (B.tongue) line(tip[0], tip[1] + 0.5, tip[0] + Math.cos(a) * 2.5, tip[1] + 0.5 + Math.sin(a) * 2.5, '#d86a7a', 1);
  if (B.shut) px(Math.round(x + 0.3), Math.round(y - 0.4), c.back); else px(Math.round(x + 0.3), Math.round(y - 0.4), '#1a1410');
}
antHead.snout = [1, 0.2, 6.8]; antHead.tube = true;                       // sin dientes: pelea con las uñas (gestures.js)
const ANT = {
  hipX: -7, shX: 6, hipH: 8.2, shH: 8.7, r: [3.4, 3.2, 3.4, 3.5], bk: [0, 0, 0.05, 0.1], neck: [2, -1], neckR: 2.3, fur: { n: 0.32, e: 0.45, s: 1.8 }, headR: 1.9,
  legs: [{ x: -7, front: false, near: false, dx: 0.5, dy: 1.5, a: 3.2, b: 3.2, c: 1.8, w: 2, w2: 2 }, { x: -7.5, front: false, near: true, dx: -0.5, dy: 1.5, a: 3.2, b: 3.2, c: 1.8, w: 2, w2: 2 },
    { x: 6.5, front: true, near: false, dx: 0.5, dy: 1.5, a: 3.3, b: 3.2, c: 1.6, w: 2, w2: 2, paw: 2 }, { x: 6, front: true, near: true, dx: -0.5, dy: 1.5, a: 3.3, b: 3.2, c: 1.6, w: 3, w2: 2, paw: 2 }],
  gaits: { walk: { duty: 0.7, offs: [0, 0.5, 0.25, 0.75], stride: 5, lift: 1.7, bob: 0.5 }, run: { duty: 0.5, offs: [0, 0.5, 0.5, 0], stride: 7.5, lift: 2.2, bob: 0.9 } },
  tail: { root: [-3, -2], n: 6, len: 1.9, w: [4, 6, 8, 8, 6, 3], rest: A_TAIL.rest, k: 5, grav: 25, bush: true, col: () => A_COL.fur },
  pose: {
    stand: { h: 1, f: 1, head: [2, 1], snout: 0.35 },
    walk: { h: 1, f: 0.96, head: [3, 3], snout: 0.6 },                  // barre el suelo con el hocico
    run: { h: 0.95, f: 0.9, head: [3, 1], snout: 0.3, tail: A_TAIL.run, fast: true },
    dig: { h: 1.05, f: 0.82, fx: [0, 1], head: [3, 8], snout: 1.0, ground: true },
    sleep: { h: 0.24, f: 0.26, legs: 'fold', fx: [2, 3], head: [1, 3], snout: 0.9, sag: -1.2, tail: A_TAIL.curl, tailFront: true },
  },
  head: antHead,
};
function antStripe(B, P) {                                                // la franja negra (con borde blanco) del hombro
  const [x0, y0] = B.spine[3], [x1, y1] = B.spine[1], r = P.r[3], n = 9, c = P.col;
  for (let i = 0; i <= n; i++) {                                          // nace ancha en el pecho y termina en punta sobre el lomo
    const f = i / n, x = x0 + 1.2 + (x1 - x0) * f * 0.95, y = y0 + r * (0.75 - f * 1.35) + (y1 - y0) * f, w = Math.max(1, Math.round((1 - f) * r * 0.95));
    R(Math.round(x), Math.round(y - w / 2) - 1, 1, 1, c.white); R(Math.round(x), Math.round(y - w / 2), 1, w, c.dark); if (f < 0.75) R(Math.round(x), Math.round(y - w / 2) + w, 1, 1, c.white);
  }
}
export function anteaterBody(c, s, t, o) {
  const P = c.young ? babyScaled(ANT, 0.8, 'ant') : ANT, B = s.body ??= newBody(P), moving = s.v > 0.03;   // la cría: hocico corto, cabeza grande
  s.P ??= { ...P, col: A_COL };
  let mode = c.s === 'sleep' || (c.young && c.mom) ? 'sleep' : c.s === 'dig' ? 'dig' : moving ? (s.v > 1.2 ? 'run' : 'walk') : 'stand';
  let L = c.young ? null : critterGesture(s, s.P, o, t);
  if (!L && !c.young && !moving && (c.spo && c.spo.st !== 'wait' || c.wrath || c.s === 'rear')) { const w = Math.sin(t * 2.4 + s.q * 6); mode = 'stand'; L = { strike: 3, pose: { h: 0.98, f: 1.95, dx: [3, -7.5], fx: [5, 0], head: [2.4, -1.6], snout: 0.25, fast: true }, reach: B => { const [x, y] = B.spine[3]; return [null, null, [x + 6.4, y - 3.4 + w, -0.5], [x + 6, y + 2 - w, 0.3]]; } }; }   // avisa: parado en las patas y la cola, con los brazos abiertos
  const face = c.face ?? 1;
  if (s.face !== face) { s.face = face; B.legs.forEach((L, i) => { L.plant = B.trk + P.legs[i].x; L.air = false; }); }
  B.tongue = mode === 'dig' && Math.sin(t * 14 + s.q * 5) > 0;
  const tear = mode === 'dig' ? Math.max(0, Math.sin(t * 5 + s.q * 3)) * 0.6 : 0;
  const hurt = mode === 'sleep' ? null : takeBlow(s.P, o?.hurt, o?.blow, moving); if (hurt) s.bigU = t + 0.6;
  stepBody(B, s.P, { mode, step: s.step, v: s.v * 32, run: mode === 'run', slope: o?.slope ?? 0, look: [0, 0, 0], tear, reach: hurt?.down ? null : L?.reach, pose: hurt ? joltPose(P.pose[mode] ?? P.pose.stand, L?.pose, hurt) : L?.pose }, s.dt);
  B.strike = L?.strike ?? null; if (L) { mode = 'stand'; s.bigU = t + 0.6; }
  if (mode === 'dig') { const L = B.legs[3], u = (t * 3 + s.q) % 1; L.fx += 1 + (u < 0.5 ? u * 4 : (1 - u) * 4); L.fy -= u < 0.5 ? 2 * u * 2 : 2 * (1 - u) * 2; }   // rasca con la mano
  B.shut = !!hurt?.shut || mode === 'sleep' || blink(s, t, 2, 7);
  if (!c.young) {                                                         // dónde va la cría: sobre el lomo, más cerca del anca, para que se vea la cruz de ella
    const [a0, a1] = [B.spine[1], B.spine[2]], dx = a1[0] - a0[0], dy = a1[1] - a0[1], L = Math.hypot(dx, dy) || 1, r = P.r[1] - 0.6;
    c.carry = { x: a0[0] + dy / L * r, y: a0[1] - dx / L * r, a: Math.atan2(dy, dx), sleep: mode === 'sleep', walk: mode === 'walk' || mode === 'run', ph: B.ph };
  }
  const big = (s.bigU ?? 0) > t, W = big ? 74 : 54, H = big ? 42 : 24, ox = big ? 32 : 27, oy = H - 1;
  const key = bodyKey(B) + (B.shut ? 1 : 0) + (B.tongue ? 1 : 0) + mode;
  hugs(hurt?.down ? null : embraced(L, null, o?.foe));
  const img = bake(s, key, W, H, () => paintBody(B, s.P, ox, oy, { over: () => antStripe(B, s.P) }), A_COL.rim);
  return { img, ax: ox, ay: oy };
}

// Los mismos cuerpos, para cuando se mueren (dead.js).
export const DEAD = {
  jaguar: (y, q) => { const k = y ? 0.55 : 1, P = y ? babyScaled(JAG, k, 'jag') : JAG; return { ...P, over: jagMarks, col: J_COL, spots: jagSpots(q).map(([u, v, r, c]) => [u * k, v, r * k, c]) }; },
  caiman: y => ({ ...CAI, col: y ? C_YOUNG : C_COL, baby: y, over: scutes }),
  anteater: y => ({ ...(y ? babyScaled(ANT, 0.8, 'ant') : ANT), col: A_COL, over: antStripe }),
};
