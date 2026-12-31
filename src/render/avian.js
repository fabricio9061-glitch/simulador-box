// Cuerpos físicos de las aves y el murciélago (ver body.js):
// · posados, caminando o nadando: el mismo esqueleto de dos patas que la gallina (los pies pisan y no patinan, el cuerpo se
//   inclina según la postura, la cabeza va con un resorte adonde mira, la cola con inercia), con el ala plegada encima;
// · el pato nada flotando con las patas que reman, mete la cabeza abajo con la cola para arriba (come), duerme con el pico
//   escondido en el lomo; vuela de costado con las alas que suben y bajan y las puntas que se doblan atrasadas;
// · el águila, el buitre, el búho, la golondrina y el murciélago, en vuelo, vistos de frente: cada ala es un brazo con
//   hombro, muñeca y punta; la mano va atrasada respecto del brazo (un resorte), así al aletear el ala se curva como una
//   de verdad, al planear las puntas se flexionan con el aire, al girar se ladean y en picada se pliegan.
import { eyeInk } from './hurt-now.js?v=811';
import { newBody, stepBody, paintBody, bodyKey, snout, rot, mix, shade, voval } from './body.js?v=811';
import { wingFold, wingOpen, wingSkin, tailFan } from './feathers.js?v=811';
import { flesh } from './flesh.js?v=811';
import { motion, bake, now, blink, clamp, frac, PI, R, px, line, oval, tri } from './rig-kit.js?v=811';
import { dozing } from '../world/critter-mind.js';

// ------------------------------------------------------------- de costado (body.js, dos patas)
export const leg2 = (x, o) => [{ x, front: false, near: false, dx: 0.6, dy: o.dy, a: o.a, b: o.b, c: o.c ?? 0.4, w: o.w ?? 1, w2: 1, paw: o.paw ?? 3 },
  { x: x - 0.5, front: false, near: true, dx: 0, dy: o.dy, a: o.a, b: o.b, c: o.c ?? 0.4, w: o.w ?? 1, w2: 1, paw: o.paw ?? 3 }];
// La cabeza: redonda y con luz, coronilla y mejilla de otro tono, ojo con brillo, pico de dos tonos (ganchudo en las rapaces).
// o: { r, beak, bw, bw2, by, hook, cere, eye: [dx, dy], eyeC, iris, extra }
export function birdHead(o) {
  return (B, P, x, y, a) => {
    const c = P.col, g = B.gape;
    if (g > 0.15) snout(x + o.r * 0.6, y + 0.8, a + g * 0.6, o.beak * 0.9, 0.9, 0.6, shade(c.beak, 0.7));
    const tip = snout(x + o.r * 0.6, y + (o.by ?? 0.2), a - g * 0.2, o.beak + 0.4, o.bw ?? 1.4, o.bw2 ?? 0.8, c.beak);
    if (o.hook) { px(Math.round(tip[0] - 0.4), Math.round(tip[1] + 0.6), shade(c.beak, 0.62)); }
    voval(x, y, o.r, o.r * 0.95, { base: c.head, back: c.crown ?? c.head, belly: c.cheek ?? c.head, backAt: -0.25, bellyAt: 0.35 }, { seam: true });
    if (o.cere) { const [cx, cy] = rot(a, o.r * 0.9, 0); px(Math.round(x + cx), Math.round(y + cy), o.cere); }
    const [ix, iy] = rot(a * 0.5, o.eye[0], o.eye[1]), X = Math.round(x + ix), Y = Math.round(y + iy);
    if (B.shut) px(X, Y, c.headD ?? c.back); else { if (o.iris) px(X - 1, Y, eyeInk(o.iris)); px(X, Y, eyeInk(o.eyeC ?? '#141018')); }
    o.extra?.(B, P, x, y, a);
  };
}
// ---- el frío y el calor en el cuerpo ---- (lo que siente, c.cal, lo lleva world/body-heat.js) Con frío se esponjan (el aire entre las plumas abriga), esconden una pata
// entre las plumas y meten el pico en el lomo; con calor aprietan las plumas, despegan y dejan caer las alas, y abren el pico con la garganta temblando
// (Stanford Birds, «Temperature Regulation and Behavior»). Va de a poco. Devuelve { puff, hot } de 0 a 3 y pant, lo abierto del pico en este momento.
const CALM = { puff: 0, hot: 0, pant: 0 };
export function birdWeather(c, s, t) {
  const v = c.dead || c.mad?.z || c.tox ? 0 : c.cal ?? 0, k = Math.min(1, s.dt * 0.8), to = (v, a) => clamp((v - a) / 0.45, 0, 1); if (!v && !s.wp && !s.wh) return CALM;
  s.wp = (s.wp ?? to(-v, 0.1)) + (to(-v, 0.1) - (s.wp ?? 0)) * k; s.wh = (s.wh ?? to(v, 0.12)) + (to(v, 0.12) - (s.wh ?? 0)) * k; if (s.wp < 0.01) s.wp = 0; if (s.wh < 0.01) s.wh = 0;
  const puff = Math.ceil(s.wp * 3 - 0.2), hot = Math.ceil(s.wh * 3 - 0.2);
  return { puff, hot, pant: hot ? 0.35 + hot * 0.1 + (Math.sin(t * 15 + s.q * 6) > 0 ? 0.25 : 0) : 0 };
}
// El mismo cuerpo, más gordo de plumas: los radios crecen y las patas quedan medio tapadas.
const fatOf = (P, s, n) => { if (!n) return P; const m = (s.fat ??= []), f = P.r[2] * 0.09 * n; if (m[n]?.of !== P) m[n] = { of: P, P: { ...P, r: P.r.map(v => v + f), neckR: P.neckR + f * 0.8 } }; return m[n].P; };
export function foldWing(B, P) {                                                // el ala plegada sobre el flanco, las puntas pasando la cola
  const [x0, y0] = B.spine[3], [x1, y1] = B.spine[0], r = P.r[2], f = B.fluff ?? 0, C = P.col;
  const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, o = P.wingOver ?? 2;
  wingFold(x0 + ux * (P.wingIn ?? 0.6), y0 + uy * (P.wingIn ?? 0.6) - r * (P.wingUp ?? 0.18), x1 + ux * o - (B.droop ?? 0) * 0.5, y1 + uy * o + (P.wingTip ?? 0) + (B.droop ?? 0), r * 0.78 + f, { cov: C.cov ?? C.wing, wing: C.wing, tip: C.wingTip ?? shade(C.wing, 0.7), spec: C.spec });
}
// ala de costado en vuelo (el pato): sube y baja desde el hombro, la mano atrasada
function sideWing(B, P, far) {
  const [sx, sy] = B.spine[2], w = B.wing ?? 0, k = (w + 1) / 2;         // w: -1 arriba … 1 abajo
  const a = -1.9 + k * 3.1, a2 = (B.wingH ?? a), L1 = P.wing[0], L2 = P.wing[1], ox = far ? 1.5 : 0, y0 = sy - P.r[2] * 0.45;
  const wx = sx + Math.cos(a) * L1 - 1 + ox, wy = y0 + Math.sin(a) * L1, tx = wx + Math.cos(a2 + 0.5) * L2 - 2, ty = wy + Math.sin(a2 + 0.3) * L2, C = P.col;
  wingOpen([sx + ox + 1, y0], [wx, wy], [tx, ty], [-4.6, 0.6 + (a > 0 ? -0.8 : 0.6)], { cov: C.cov ?? C.wing, wing: C.wing, fly: C.spec && !far ? C.fly ?? C.wing : C.wing, tip: C.wingTip ?? shade(C.wing, 0.7), edge: C.spec }, { n: 5, slot: 0.3, edge: !!C.spec }, far ? -1 : 0);
}

const DUCK_TAIL = { rest: [-2.7, -2.5], run: [-2.9, -2.8], up: [-1.7, -1.5] };
// macho: cabeza verde con brillo, collar blanco, pecho castaño, flancos grises y cola negra; hembra: parda y moteada
const duckPal = (F, young) => young
  ? { base: '#f0cc58', back: '#b58a34', belly: '#f8e8a0', head: '#f2d060', crown: '#a87c30', cheek: '#f8e49a', headD: '#a87c30', beak: '#d88a48', far: '#c8702a', near: '#e8883a', paw: '#e8883a', farPaw: '#c8702a', wing: '#d8b048', wingTip: '#a87c30', rim: '#8a6a20' }
  : F ? { base: '#a07a52', back: '#6e5030', belly: '#c9a97c', spot: '#5e4228', head: '#a88460', crown: '#5e4228', cheek: '#c0a078', headD: '#5e4228', beak: '#d0964a', far: '#c8702a', near: '#e8883a', paw: '#e8883a', farPaw: '#c8702a', cov: '#94704a', wing: '#7e5e3c', wingTip: '#4e3824', spec: '#3f62c4', rim: '#4a3420' }
    : { base: '#c4c0b8', back: '#7c7468', belly: '#e4e0d6', head: '#2f7d48', crown: '#246a44', cheek: '#2a6e4e', headD: '#174a30', beak: '#e6c044', far: '#c8702a', near: '#e8883a', paw: '#e8883a', farPaw: '#c8702a', cov: '#a29a8c', wing: '#857b6e', wingTip: '#4c463e', spec: '#3f62c4', chest: '#7e4630', rim: '#4a463e', tailC: '#2a2826' };
const DUCK = {
  hipX: -3, shX: 3.5, hipH: 4.6, shH: 5.4, r: [3.2, 3.6, 3.6, 3.1], neck: [1, -2.4], neckR: 1.4, headR: 2,
  legs: leg2(0, { dy: 2.4, a: 1.6, b: 1.6, paw: 3 }), wing: [6, 7],
  gaits: { walk: { duty: 0.6, offs: [0, 0.5], stride: 3, lift: 1, bob: 0.6 }, run: { duty: 0.5, offs: [0, 0.5], stride: 4.5, lift: 1.4, bob: 0.8 } },
  tail: { root: [-3.2, -1.4], n: 2, len: 1.6, w: [3, 2], rest: DUCK_TAIL.rest, k: 12, grav: 8, col: (i, n, c) => (c.tailC && i === n ? c.tailC : null) },
  pose: {
    stand: { h: 1, f: 1, head: [1.5, -2.5], snout: 0.1 }, walk: { h: 1, f: 1, head: [2, -2], snout: 0.15 },
    run: { h: 0.95, f: 1, head: [3, -1], snout: 0.05, fast: true },
    peck: { h: 1, f: 0.8, head: [3, 8], snout: 1.2, ground: true, fast: true },
    swim: { h: 0.62, f: 0.68, legs: 'paddle', head: [1.5, -2.5], snout: 0.1 },
    dabble: { h: 1.25, f: 0.15, legs: 'paddle', head: [3, 5], snout: 1.4, tail: DUCK_TAIL.up },   // cabeza abajo, cola arriba
    back: { h: 0.62, f: 0.68, legs: 'paddle', head: [-0.5, -2.2], snout: 3.0 },   // mira para atrás
    preen: { h: 0.62, f: 0.68, legs: 'paddle', head: [-1.5, 0], snout: 2.4 },     // se acicala el lomo
    sleep: { h: 0.62, f: 0.64, legs: 'paddle', head: [-2.5, 0.3], snout: 2.8 },   // el pico escondido en el lomo
    cold: { h: 0.85, f: 0.95, head: [-2.5, 0.3], snout: 2.8 },                      // parado en una pata, con el pico en el lomo
    sleepL: { h: 0.45, f: 0.48, legs: 'fold', head: [-2.5, 0.3], snout: 2.8 },
    brood: { h: 0.45, f: 0.5, legs: 'fold', head: [1.5, -2], snout: 0.1 },
    hurt: { h: 0.62, f: 0.55, head: [2, -2.4], snout: 0.1, tail: [-3.0, 3.1] },
    fly: { h: 1.4, f: 1.45, legs: 'tuck', head: [3.5, 0.5], snout: 0, tail: [-3.0, -3.1] },
  },
  head: birdHead({ r: 2.2, beak: 2.6, bw: 1.8, bw2: 1.4, by: 0.5, eye: [0.5, -0.5] }),
  over: (B, P) => {
    if (P.col.chest) {
      const [x, y] = B.spine[3], H = B.head, nx = B.nb[0] * 0.55 + H[0] * 0.45, ny = B.nb[1] * 0.55 + H[1] * 0.45;
      flesh([[x - 0.4, y + 0.7, 2.7], [x + 0.9, y + 0.1, 2.1]], { base: P.col.chest }, {});   // el pecho castaño
      if (B.mode !== 'sleep' && B.mode !== 'sleepL' && B.mode !== 'back' && B.mode !== 'preen') R(Math.round(nx - 1.4), Math.round(ny), 3, 1, '#f4f1ea');   // el collar blanco
    }
    if (B.mode === 'fly' || B.hurt) sideWing(B, P, false); else foldWing(B, P);
  },
  under: (B, P) => { if (B.mode === 'fly') sideWing(B, P, true); },
};
const DSCALE = new Map();
function duckDef(young) {
  if (!young) return DUCK;
  let D = DSCALE.get('y');
  if (D) return D;
  const k = 0.55, m = v => v * k;
  D = { ...DUCK, hipX: m(DUCK.hipX), shX: m(DUCK.shX), hipH: m(DUCK.hipH) + 0.3, shH: m(DUCK.shH) + 0.3, r: DUCK.r.map(v => v * 0.62), neck: DUCK.neck.map(m), neckR: 1.2, headR: 1.6,
    legs: leg2(0, { dy: 1.2, a: 1, b: 1, paw: 2 }), wing: [2, 2],
    gaits: { walk: { duty: 0.6, offs: [0, 0.5], stride: 2, lift: 0.8, bob: 0.4 }, run: { duty: 0.5, offs: [0, 0.5], stride: 3, lift: 1, bob: 0.6 } },
    tail: { ...DUCK.tail, root: [-1.8, -0.8], n: 1, len: 1, w: [2] },
    pose: Object.fromEntries(Object.entries(DUCK.pose).map(([n, p]) => [n, { ...p, head: p.head.map(v => v * 0.6) }])),
    head: birdHead({ r: 1.9, beak: 1.3, bw: 1.1, bw2: 0.8, by: 0.5, eye: [0.5, -0.4] }), wingOver: -0.4, wingIn: 1,
    over: (B, P) => foldWing(B, P), under: null };
  DSCALE.set('y', D);
  return D;
}
const DUCK_SPOTS = [[1, -0.3, 0.8], [2.6, 0.45, 0.7], [4.4, -0.1, 0.8], [6, 0.5, 0.7], [3.4, -0.7, 0.6]];
const duckLook = (P0, F, young) => { const col = duckPal(F, young); return { ...P0, col, neckCol: { base: col.head, back: col.crown, belly: col.cheek, spot: null }, fur: young ? { n: 0.3, e: 0.5, s: 1.6 } : F ? { n: 0.4, e: 0, s: 1.5 } : null, spots: F && !young ? DUCK_SPOTS : null }; };
export function duckBody(c, s, t, o) {
  const young = !!c.young, F = c.sex === 'F', P0 = duckDef(young);
  if (!s.body || s.young !== young) { s.body = newBody(P0); s.young = young; s.P = null; }
  if (!s.P) s.P = duckLook(P0, F, young);
  const P = s.P, B = s.body, flying = !young && (c.flock || c.s === 'fly' || s.z > 0.12), moving = s.v > 0.03;
  let mode;
  if (flying) mode = 'fly';
  else if (c.s === 'decoy') mode = 'hurt';                          // se arrastra con un ala caída (ai/critter-ethology.js)
  else if (c.land) mode = c.s === 'sleep' || c.s === 'rest' ? 'sleepL' : c.s === 'brood' ? 'brood' : moving ? (s.v > 0.8 ? 'run' : 'walk') : c.s === 'forage' && now(s, 'peck', t, 0.5, 1.6, 0.3) >= 0 ? 'peck' : 'stand';
  else if ((c.s === 'dabble' && !s.att) || (c.s === 'under' && (c.ut ?? 0) - (c.t ?? 0) < 8)) mode = 'dabble';   // comiendo en el fondo, o al zambullirse (la cola arriba y adentro)
  else if (c.s === 'sleep' || c.s === 'rest') mode = now(s, 'peek', t, 4, 12, 1.2) >= 0 ? 'swim' : 'sleep';
  else if (c.s === 'brood') mode = 'brood';
  else {
    mode = 'swim';
    if (!moving && !s.att) { if (now(s, 'preen', t, 6, 16, 2.4) >= 0) mode = 'preen'; else if (now(s, 'back', t, 3, 9, 1.3) >= 0) mode = 'back'; }
  }
  const air = flying ? CALM : birdWeather(c, s, t), still = mode === 'swim' && !moving || mode === 'stand' || mode === 'back';
  if (air.puff > 1 && still && !s.att) mode = c.land ? 'cold' : now(s, 'peek', t, 3, 9, 1.4) >= 0 ? 'swim' : 'sleep';   // helado: el pico en el lomo
  const one = c.land && air.puff > 0 && (mode === 'cold' || mode === 'stand' || mode === 'back') && !moving;
  const face = c.face ?? 1;
  if (s.face !== face) { s.face = face; B.legs.forEach((L, i) => { L.plant = B.trk + P.legs[i].x; L.air = false; }); }
  if (flying) { s.fl = (s.fl ?? 0) + s.dt * 3.4; B.wing = Math.sin(s.fl * PI * 2); B.wingH = (B.wingH ?? 0) + ((-1.9 + (B.wing + 1) / 2 * 3.1) - (B.wingH ?? 0)) * Math.min(1, s.dt * 14); }
  const mad = !!c.spo && !flying;                                      // le hace frente a uno que se arrimó a sus patitos (ai/temper.js): las alas abiertas, a los aletazos
  if (mad && mode !== 'swim') mode = moving ? 'run' : 'stand';
  B.hurt = mode === 'hurt' || mad;
  if (B.hurt) { const u = mad || now(s, 'flop', t, 0.7, 1.8, 0.7) >= 0; B.wing = u ? 0.1 + Math.sin(t * 30) * 0.5 : 0.95; B.wingH = u ? 0.6 + Math.sin(t * 30 - 0.6) * 0.8 : 1.5; }   // el ala arrastrando por el suelo, y aletazos que no sirven
  let look = [0, 0, 0];
  if (mode === 'swim' && moving) look = [Math.sin(s.dist * 32 / 3) > 0 ? 0.6 : 0, 0, 0];   // cabecea con cada palada
  if (mode === 'walk') look = [0, 0, Math.sin(B.ph * PI * 2) * 0.15];  // se bambolea
  if (mode === 'preen') look = [0, Math.sin(t * 11) > 0 ? 0.6 : 0, 0];
  if (mode === 'swim' && now(s, 'wag', t, 5, 14, 0.35) >= 0) B.swish = Math.sin(t * 40) > 0 ? 0.5 : -0.5;
  const wet = !c.land && !flying;
  stepBody(B, P, { mode, step: s.step, v: s.v * 32, run: mode === 'run', slope: c.land ? o?.slope ?? 0 : 0, look, gape: mode === 'dabble' || mode === 'peck' ? 0 : air.pant, tear: 0, wet: wet && mode !== 'dabble' }, s.dt);
  B.tuck = one ? 0 : null; B.droop = air.hot * 0.5; B.shut = (mode === 'sleep' || mode === 'sleepL') && !(air.puff > 1 && !['sleep', 'rest'].includes(c.s) && frac(t * 0.13 + s.q) < 0.5) || blink(s, t, 2, 7);
  const W = young ? 18 : 30, H = young ? 14 : 24, ox = W / 2, oy = young ? 12 : 20;
  const PF = fatOf(P, s, air.puff), key = bodyKey(B) + (B.shut ? 1 : 0) + mode + (one ? 'u' : '') + air.puff + ',' + air.hot + (flying || B.hurt ? Math.round(B.wing * 4) + ',' + Math.round(B.wingH * 4) : '');
  const img = bake(s, key, W, H, () => paintBody(B, PF, ox, oy, { over: () => P.over?.(B, PF), under: () => P.under?.(B, PF) }), P.col.rim);
  if (flying) return { img, ax: ox, ay: oy };
  if (c.land) return { img, ax: ox, ay: oy };
  return { img, ax: ox, ay: oy - Math.round(young ? 1.5 : 2.5), water: true };   // en el agua: la línea del agua por la panza
}

// rapaces y golondrina posadas (de costado)
const EAG_TAIL = { rest: [2.0, 1.95, 1.9] };
// se sacude: las plumas paradas, el ala más gorda
function rouse(B, P) { B.fluff = 1.3; foldWing(B, P); B.fluff = 0; }
const EAGLE_P = {
  hipX: -1.5, shX: 2.5, hipH: 5, shH: 9.5, r: [2.8, 3.3, 3.6, 3.3], neck: [1, -1.8], neckR: 2, headR: 2.4, wingOver: 3,
  fur: { n: 0.45, e: 0, s: 1.7 }, wingTip: 0.6,
  legs: leg2(0.5, { dy: 2, a: 1.8, b: 1.8, c: 1, w: 2, paw: 3 }).map(L => ({ ...L, m: 3.4 })),
  gaits: { walk: { duty: 0.6, offs: [0, 0.5], stride: 3, lift: 1.2, bob: 0.5 }, run: { duty: 0.5, offs: [0, 0.5], stride: 4, lift: 1.6, bob: 0.8 } },
  tail: { root: [-2.6, 1.6], n: 3, len: 2, w: [3, 3, 2], rest: EAG_TAIL.rest, k: 10, grav: 10, col: (i, n, c) => (c.tailC && i > 1 ? c.tailC : null) },
  pose: { stand: { h: 1, f: 1, head: [1.5, -2], snout: 0.25 }, walk: { h: 1, f: 0.95, head: [2, -1.5], snout: 0.3 },
    back: { h: 1, f: 1, head: [-0.5, -2], snout: 2.9 }, down: { h: 1, f: 0.9, head: [2.5, 0], snout: 0.8 },
    eat: { h: 0.9, f: 0.72, head: [3, 6], snout: 1.1, ground: true, fast: true }, rouse: { h: 1, f: 1, head: [1.5, -2], snout: 0.25 } },
  head: birdHead({ r: 2.3, beak: 1.8, bw: 1.6, bw2: 1, hook: true, by: 0.1, cere: '#f0c860', iris: '#f2d25a', eye: [1, -0.5] }),
  over: (B, P) => { foldWing(B, P); if (B.rouse) rouse(B, P); },
};
const EAGLE_COL = { base: '#6b4526', back: '#4c3019', belly: '#8a5f38', head: '#f6f3ec', crown: '#ffffff', cheek: '#e2e0dc', headD: '#cfd2d6', beak: '#eab040', far: '#4a2e18', near: '#6b4526', sock: '#e8a83a', farSock: '#c88a2a', limb: '#7a5230', paw: '#e8a83a', farPaw: '#c88a2a', cov: '#7a5230', wing: '#583a20', wingTip: '#33211a', rim: '#2e1c10', tailC: '#eceae4' };
// El águila joven ya vuela, pero es toda marrón y con el pico oscuro: la cabeza y la cola blancas le salen de grande (allaboutbirds.org/guide/Bald_Eagle/id).
const EAGLET_COL = { ...EAGLE_COL, head: '#5a3a22', crown: '#6b4526', cheek: '#7a5230', headD: '#4c3019', beak: '#4a4038', tailC: '#6e5a44' };
const VULT_P = { ...EAGLE_P, shH: 8, neck: [1.5, -0.5], neckR: 1.4, headR: 1.8,
  pose: { ...EAGLE_P.pose, stand: { h: 1, f: 1, head: [2.5, 0.5], snout: 0.4 }, walk: { h: 1, f: 0.95, head: [3, 1], snout: 0.5 }, eat: { h: 0.9, f: 0.65, head: [3, 7], snout: 1.2, ground: true, fast: true },
    wait: { h: 1, f: 1, head: [2.5, 0.5], snout: 0.4 } },
  head: birdHead({ r: 1.9, beak: 1.7, bw: 1.4, bw2: 1, hook: true, eye: [0.6, -0.4], extra: (B, P, x, y) => px(Math.round(x - 0.2), Math.round(y - 2.1), '#b0584e') }),
  over: (B, P) => {
    const [x, y] = B.spine[3];
    foldWing(B, P);
    if (B.rouse) rouse(B, P);
    flesh([[x - 1.2, y - P.r[3] + 1.3, 1.3], [x + 1.2, y - P.r[3] + 1.6, 1.7], [x + 2.6, y - 0.4, 1.3]], { base: '#efeadf', back: '#ffffff', belly: '#cfc8ba' }, { fur: { n: 0.5, e: 0.7, s: 1.2 } });   // la gorguera blanca, de plumón
  } };
const VULT_COL = { base: '#302a2e', back: '#221d22', belly: '#453c3e', head: '#d99a8c', crown: '#c47e72', cheek: '#e6b2a2', headD: '#a8685e', beak: '#ece6da', far: '#6a5e5a', near: '#3a3236', limb: '#3a3236', sock: '#a89890', farSock: '#8a7a70', paw: '#a89890', farPaw: '#8a7a70', cov: '#3e363a', wing: '#2c262a', wingTip: '#1b171b', rim: '#0e0a0c' };
const SW_P = { hipX: -1.5, shX: 2, hipH: 2.2, shH: 3, r: [1.5, 1.8, 1.9, 1.7], neck: [0.8, -1.2], neckR: 1.1, headR: 1.5, wingOver: 4,
  legs: leg2(0.3, { dy: 1.2, a: 0.8, b: 0.6, c: 0.2, paw: 2 }),
  gaits: { walk: { duty: 0.6, offs: [0, 0.5], stride: 1.5, lift: 0.6, bob: 0.2 }, run: { duty: 0.6, offs: [0, 0.5], stride: 1.5, lift: 0.6, bob: 0.2 } },
  tail: { root: [-1.6, -0.4], n: 3, len: 1.6, w: [1, 1, 1], rest: [3.0, 3.0, 2.95], k: 10, grav: 5 },
  pose: { stand: { h: 1, f: 1, head: [1, -0.5], snout: 0.05 }, back: { h: 1, f: 1, head: [-0.3, -0.8], snout: 2.9 }, preen: { h: 1, f: 1, head: [-0.5, 0.5], snout: 2.2 } },
  head: birdHead({ r: 1.5, beak: 0.9, bw: 0.9, bw2: 0.6, eye: [0.4, -0.4], extra: (B, P, x, y) => { px(Math.round(x + 0.8), Math.round(y + 0.8), '#c8502e'); px(Math.round(x), Math.round(y + 1.3), '#c8502e'); } }),   // la garganta roja
  over: (B, P) => { foldWing(B, P); const T = B.tail; line(T[1].x, T[1].y + 1, T[3].x - 1, T[3].y + 1.5, P.col.back, 1); },   // la cola en tijera
};
const SW_COL = { base: '#2f49a0', back: '#24397f', belly: '#f0e6d8', bellyAt: 0.05, head: '#2f49a0', crown: '#24397f', headD: '#141c48', beak: '#1c1a22', far: '#141018', near: '#262030', paw: '#262030', farPaw: '#141018', cov: '#3a58b4', wing: '#27397c', wingTip: '#1a2450', rim: '#0a0e28' };
export function perched(c, s, t, o, P0, COL, mode, extra) {
  if (!s.body) s.body = newBody(P0);
  if (!s.P) s.P = { ...P0, col: COL };
  const P = s.P, B = s.body, face = c.face ?? 1;
  if (s.face !== face) { s.face = face; B.legs.forEach((L, i) => { L.plant = B.trk + P.legs[i].x; L.air = false; }); }
  const air = birdWeather(c, s, t), idle = !['eat', 'feed', 'toss', 'peck', 'walk', 'preen', 'sleep'].includes(mode) && s.v < 0.03, tuckUp = idle && air.puff > 0 && !s.att;
  const nod = dozing(c) && idle && !tuckUp;                              // dormida: la cabeza hundida entre los hombros y los ojos cerrados
  let pose; if (nod) { const S0 = P.pose.stand; pose = { ...S0, h: 0.95, head: [S0.head[0] * 0.5, S0.head[1] + 1] }; } else if (tuckUp) { const S0 = P.pose.stand, hide = air.puff > 1 && now(s, 'peek', t, 3, 9, 1.6) < 0; mode = hide ? 'cold' : mode; pose = hide ? P.pose.sleep ?? { ...S0, h: 0.9, f: S0.f * 0.95, head: [-1.4, 0.4], snout: 2.7 } : { ...S0, h: 1 - air.puff * 0.04, head: [S0.head[0] * 0.7, S0.head[1] + air.puff * 0.55] }; }   // la cabeza hundida entre las plumas; con mucho frío, el pico en el lomo
  stepBody(B, P, { mode, pose, step: s.step, v: s.v * 32, slope: 0, look: tuckUp || nod ? [0, 0, 0] : extra?.look ?? [0, 0, 0], tear: extra?.tear ?? 0, gape: idle ? air.pant : 0, perch: (extra?.low ?? 2) > 2 }, s.dt);
  B.tuck = tuckUp ? 0 : null; B.droop = idle ? air.hot * 0.6 : 0; B.warm = air.hot; const PF = fatOf(P, s, air.puff);
  B.shut = mode === 'cold' && frac(t * 0.11 + s.q) < 0.6 || blink(s, t, 2, 6) || dozing(c); B.rouse = !!extra?.rouse;
  const W = extra?.W ?? 30, H = extra?.H ?? 26, ox = W / 2, oy = H - (extra?.low ?? 2);                 // low: lo que cuelga por debajo de las patas (la cola larga)
  const key = bodyKey(B) + (B.shut ? 1 : 0) + (B.rouse ? 1 : 0) + mode + (tuckUp ? 'u' : nod ? 'z' : '') + air.puff + ',' + air.hot + (extra?.key ?? '');
  const img = bake(s, key, W, H, () => paintBody(B, PF, ox, oy, { over: () => { if (mode === 'eat') carrion(B, ox, oy); P.over?.(B, PF); extra?.over?.(B, P); } }), COL.rim);
  return { img, ax: ox, ay: oy };
}
function carrion(B, ox, oy) { const x = B.head[0] + 1; voval(x, -1.4, 3.6, 1.6, { base: '#7a5434', back: '#8e6844', belly: '#c8a988' }); R(Math.round(x - 1), -2, 3, 1, '#a83c30'); px(Math.round(x), -2, '#d8705c'); }   // la presa o la carroña, en el suelo

// ------------------------------------------------------------- en vuelo, de frente
// sp: { body: [rx, ry], arm, hand, chord, col: { body, belly, wing, wing2, tip, head }, head(x, y, s), tail(x, y, s), membrane }
export const FLY = {
  eagle: { body: [2.3, 3.6], arm: 5, hand: 6.6, chord: 4.4, n: 6, slot: 0.8, col: { body: '#6b4526', back: '#7a5230', belly: '#7e5632', cov: '#7a5230', wing: '#583a20', fly: '#49301c', tip: '#33211a', tail: '#f2f0ea', tailTip: '#dcdcda' }, tail: [4.4, 1.8],
    head: (x, y) => { voval(x + 0.5, y - 0.6, 2.1, 2, { base: '#f6f3ec', belly: '#dedcd8' }); px(x - 1, y - 1, '#241a14'); px(x + 1, y - 1, '#241a14'); px(x, y, '#eab040'); px(x, y + 1, '#c07e22'); } },
  eaglet: { body: [2.3, 3.6], arm: 5, hand: 6.6, chord: 4.4, n: 6, slot: 0.8, col: { body: '#5e3c22', back: '#6b4526', belly: '#8a6a4a', cov: '#6b4526', wing: '#583a20', fly: '#5c4430', tip: '#33211a', tail: '#6e5a44', tailTip: '#4c3a2a' }, tail: [4.4, 1.8],
    head: (x, y) => { voval(x + 0.5, y - 0.6, 2.1, 2, { base: '#5a3a22', belly: '#7a5230' }); px(x - 1, y - 1, '#140e0a'); px(x + 1, y - 1, '#140e0a'); px(x, y, '#4a4038'); px(x, y + 1, '#2a2420'); } },
  vulture: { body: [2.4, 3.4], arm: 5.5, hand: 7, chord: 4.8, n: 7, slot: 1, col: { body: '#302a2e', back: '#3e363a', belly: '#3a3236', cov: '#3e363a', wing: '#2c262a', fly: '#d8d2c8', tip: '#1b171b', tail: '#2c262a' }, tail: [3, 1.8],
    head: (x, y) => { R(x - 2, y + 1, 5, 1, '#efeadf'); R(x - 1, y + 2, 3, 1, '#d8d0c2'); voval(x + 0.5, y, 1.5, 1.5, '#d99a8c'); px(x, y + 1, '#ece6da'); px(x - 1, y - 0, '#3a2020'); px(x + 1, y, '#3a2020'); } },
  owl: { body: [2.6, 3.2], arm: 4.5, hand: 5.4, chord: 4.4, n: 6, slot: 0.35, col: { body: '#9a6a3c', back: '#9a6a3c', belly: '#ead6ac', cov: '#a47444', wing: '#83562e', fly: '#c39a66', tip: '#6a4426', tail: '#83562e', tailTip: '#c39a66' }, tail: [3, 1.6], streak: '#a8794a',
    head: (x, y) => { voval(x + 0.5, y - 0.4, 2.9, 2.5, '#9a6a3c'); voval(x - 0.5, y - 0.2, 1.7, 1.9, '#f0e2c0', { bias: 0.3 }); voval(x + 1.5, y - 0.2, 1.7, 1.9, '#f0e2c0', { bias: 0.3 }); px(x - 1, y - 1, '#1a1414'); px(x + 1, y - 1, '#1a1414'); px(x - 2, y - 1, '#f5c23c'); px(x + 2, y - 1, '#f5c23c'); px(x, y, '#8a6a44'); px(x - 2, y - 3, '#6a4426'); px(x + 2, y - 3, '#6a4426'); } },
  swallow: { body: [1.3, 2.6], arm: 2.6, hand: 5.8, chord: 2.2, n: 4, slot: 0, col: { body: '#2f49a0', belly: '#f0e6d8', cov: '#3a58b4', wing: '#2f49a0', fly: '#24397f', tip: '#1c2a5e' },
    head: (x, y) => { voval(x + 0.5, y, 1.5, 1.3, '#2f49a0'); px(x, y + 1, '#c8502e'); }, fork: '#24397f' },
  bat: { body: [1.6, 2.5], arm: 3.8, hand: 6, chord: 4.8, membrane: true, col: { body: '#8a6650', belly: '#b08e74', wing: '#4e3a3e', bone: '#8a6654' },
    head: (x, y) => { for (const d of [-1, 1]) { R(x + d * 2, y - 3, 1, 2, '#7a5a4c'); px(x + d, y - 2, '#c09a86'); } voval(x + 0.5, y - 0.2, 2.1, 1.8, '#8a6650'); px(x - 1, y, '#141018'); px(x + 1, y, '#141018'); px(x, y + 1, '#a88470'); } },
};
// ctl: { hz (aletazos por segundo; 0 = planea), amp, dive, swoop, glide (fuerza de la flexión al planear) }
export function flyBody(c, s, t, sp, ctl) {
  const F = FLY[sp], W = sp === 'swallow' ? 26 : 36, H = 24, cx = W / 2, cy = 11;
  s.fw = (s.fw ?? Math.random()) + s.dt * (ctl.hz ?? 0);
  // el brazo: elevación (+ arriba); aletea, planea en V, se pliega en picada; al girar se ladea
  const flapV = ctl.hz ? Math.sin(s.fw * PI * 2) * (ctl.amp ?? 0.9) : 0;
  const bank = clamp((ctl.turn ?? 0) * 0.35, -0.5, 0.5);
  let base = ctl.dive ? 1.25 : ctl.swoop ? 0.9 : ctl.hz ? 0.1 : 0.22;
  const glideFlex = !ctl.hz && !ctl.dive ? Math.sin(t * 1.1 + s.q * 6) * 0.12 * (ctl.glide ?? 1) : 0;
  s.wE = s.wE ?? [base, base]; s.wH = s.wH ?? [0, 0]; s.wHv = s.wHv ?? [0, 0];
  const key0 = [], knock = s.flinch ? Math.max(0, 1 - s.flinch.u / 8) * (0.4 + 0.8 * Math.min(1, s.flinch.k)) : 0;   // le pegaron: un ala se le va para arriba y la otra para abajo
  for (let k = 0; k < 2; k++) {
    const side = k ? 1 : -1, target = base + flapV + glideFlex + bank * side + knock * (side * s.flinch?.front > 0 ? 0.9 : -0.8);
    const prev = s.wE[k];
    s.wE[k] += (target - s.wE[k]) * Math.min(1, s.dt * 30);
    // la mano: un resorte que se queda atrás del brazo (al subir el brazo la punta cae, al bajar se levanta)
    const push = -(s.wE[k] - prev) / Math.max(s.dt, 1e-3) * 0.9 + (ctl.dive ? -1.6 : 0);
    s.wHv[k] += (-(s.wH[k]) * 160 - s.wHv[k] * 14 + push * 30) * s.dt;
    s.wH[k] = clamp(s.wH[k] + s.wHv[k] * s.dt, -1.4, 1.1);
    key0.push(Math.round(s.wE[k] * 10), Math.round(s.wH[k] * 10));
  }
  const key = key0.join(',') + (ctl.swoop ? 's' : '') + (ctl.dive ? 'd' : '');
  const img = bake(s, key, W, H, () => {
    const [rx, ry] = F.body, C = F.col;
    if (F.tail) tailFan(cx, cy + ry - 1.2, PI / 2, F.tail[0], F.tail[1], C);
    if (F.fork) { line(cx - 0.5, cy + ry - 1, cx - 2.2, cy + ry + 4, F.fork, 1); line(cx + 0.5, cy + ry - 1, cx + 2.2, cy + ry + 4, F.fork, 1); px(cx, cy + ry, F.fork); }   // la cola en tijera
    for (let k = 0; k < 2; k++) {
      const side = k ? 1 : -1, e = s.wE[k], h = e + s.wH[k], fold = ctl.dive ? 0.45 : 1, sx = cx + side * (rx - 0.7), sy = cy - 1.4;
      const wx = sx + side * Math.cos(e) * F.arm, wy = sy - Math.sin(e) * F.arm, tx = wx + side * Math.cos(h) * F.hand * fold, ty = wy - Math.sin(h) * F.hand * fold + (ctl.dive ? 2 : 0);
      // las plumas cuelgan para atrás: con el ala levantada o plegada se ven más cortas
      const ch = F.chord * (0.72 + 0.28 * Math.cos(e)), CH = [-side * 0.5, ch];
      if (F.membrane) wingSkin([sx, sy], [wx, wy], [tx, ty], CH, C); else wingOpen([sx, sy], [wx, wy], [tx, ty], CH, C, { n: F.n, slot: F.slot });
    }
    voval(cx, cy, rx, ry, C.body, { bias: 0.1 }); voval(cx, cy + 0.9, rx * 0.68, ry * 0.7, C.belly, { bias: 0.25 });
    if (F.streak) for (const [dx, dy] of [[-1, 0], [1, 1], [-1, 2], [0, 1]]) px(cx + dx, cy + dy, F.streak);
    if (ctl.swoop) { line(cx - 1, cy + ry - 1, cx - 1.5, cy + ry + 2.5, '#e8a83a', 1); line(cx + 1, cy + ry - 1, cx + 1.5, cy + ry + 2.5, '#e8a83a', 1); }   // las garras adelante
    F.head(Math.round(cx), Math.round(cy - ry - 0.5), s);
  }, shade(F.col.wing, 0.5));
  return { img, ax: cx, ay: cy + 3 };
}

// ------------------------------------------------------------- a quién le toca qué
const sgn = v => (v > 0 ? 1 : v < 0 ? -1 : 0);
export function turning(s) {
  const a = Math.atan2(s.vz, s.vx);
  let d = a - (s.hd ?? a);
  if (d > PI) d -= 2 * PI; else if (d < -PI) d += 2 * PI;
  s.hd = a;
  s.turn = (s.turn ?? 0) + ((s.dt > 0 ? d / s.dt : 0) - (s.turn ?? 0)) * Math.min(1, s.dt * 3);
  return s.turn;
}
export function raptorBody(c, s, t) {
  const vul = c.k === 'vulture', kid = !vul && !!c.young, sp = vul ? 'vulture' : kid ? 'eaglet' : 'eagle', perch = vul ? c.s === 'nest' || c.s === 'eat' || c.s === 'wait' || (c.s === 'home' && s.z < 0.5) || (c.s === 'down' && s.z < 0.5) : c.s === 'nest' || c.s === 'eat';
  if (vul && c.sun && c.s === 'nest') return flyBody(c, s, t, 'vulture', { hz: 0, amp: 0.8, dive: false, turn: 0, glide: 0.5 });   // al sol de la mañana, con las alas abiertas de par en par
  if (c.spo && s.z < 0.5) return flyBody(c, s, t, sp, { hz: c.spo.hit ? 3 : 0, amp: 0.8, dive: false, turn: 0, glide: 0.5 });   // tapa la comida con las alas abiertas (ai/spoils.js)
  if (!perch) {
    const climbing = c.s === 'climb' || c.s === 'grab' || c.s === 'haul' || (c.s === 'home' && s.vz > 0.05) || (!vul && c.s === 'home');
    return flyBody(c, s, t, sp, { hz: climbing ? (vul ? 1.6 : 2.2) : 0, amp: 0.8, dive: !vul && c.s === 'dive', turn: turning(s), glide: 1.2 });
  }
  if (s.kid !== kid) { s.kid = kid; s.P = null; }                         // creció: cambia las plumas
  let mode = c.s === 'eat' ? 'eat' : c.s === 'wait' ? 'wait' : 'stand';
  if (mode === 'stand' && now(s, 'back', t, 3, 9, 1.4) >= 0) mode = 'back';
  else if (mode === 'stand' && now(s, 'down', t, 4, 11, 1.2) >= 0) mode = 'down';
  const tear = mode === 'eat' ? Math.max(0, Math.sin(t * (vul ? 9 : 6) + s.q * 4)) : 0;
  const rouse = c.s === 'wait' || now(s, 'rouse', t, 14, 30, 0.6) >= 0;
  return perched(c, s, t, null, vul ? VULT_P : EAGLE_P, vul ? VULT_COL : kid ? EAGLET_COL : EAGLE_COL, mode, { tear, rouse, W: 32, H: 26, key: kid ? 'j' : '' });
}
export function owlFly(c, s, t) {
  const swoop = c.s === 'swoop', glide = !swoop && now(s, 'glide', t, 1.2, 3, 1.4) >= 0;
  return flyBody(c, s, t, 'owl', { hz: swoop || glide ? 0 : 2.4, amp: 0.8, swoop, turn: turning(s), glide: 0.5 });
}
export function swallowBody(c, s, t, o) {
  if (c.s === 'roost') {
    let mode = 'stand';
    if (now(s, 'back', t, 2, 6, 0.9) >= 0) mode = 'back'; else if (now(s, 'preen', t, 6, 14, 1.4) >= 0) mode = 'preen';
    return perched(c, s, t, o, SW_P, SW_COL, mode, { W: 18, H: 12 });
  }
  const glide = now(s, 'glide', t, 0.6, 2, 0.7) >= 0;
  return flyBody(c, s, t, 'swallow', { hz: glide ? 0 : 6, amp: 0.9, turn: turning(s), glide: 0.6 });
}
export function batBody(c, s, t) { return flyBody(c, s, t, 'bat', { hz: 7 + s.q * 2, amp: 1, turn: turning(s) + Math.sin(t * 5 + s.q * 9) * 0.8 }); }   // a los tumbos

// ------------------------------------------------------------- búho posado (de frente)
// El búho posado mira de frente, como los de verdad. Nada está dibujado en cuadros: la cabeza va con un resorte hacia
// donde la manda la mente (gira rápido, se pasa un poquito y vuelve; puede girar hasta mirar atrás, y entonces se le ve la
// nuca), se ladea curiosa, de noche cabecea de costado para medir la distancia a la presa; el cuerpo respira, se esponja
// y se sacude; comiendo se inclina sobre la presa que tiene entre las garras y tira de ella con la cabeza.
const OWL = { body: '#9a6a3c', back: '#7c512c', dark: '#5a3a20', belly: '#ecd9b0', bellyD: '#a8794a', disc: '#f0e2c0', eye: '#f5c23c', beak: '#8a6a44', foot: '#e8a83a', rim: '#3a2414' };
function spring(s, k, target, stiff, damp, dt) {
  const v = (s[k + 'v'] ?? 0) + ((target - (s[k] ?? target)) * stiff - (s[k + 'v'] ?? 0) * damp) * dt;
  s[k + 'v'] = v; s[k] = (s[k] ?? target) + v * dt; return s[k];
}
export function owlPerch(c, s, t, o) {
  const dt = clamp(s.dt, 0, 0.05), eat = c.s === 'eat', sleep = c.s === 'roost', night = !!o?.night;
  // adónde quiere mirar: de a ratos gira la cabeza; si algo le llamó la atención, lo mira; comiendo, abajo
  if (t >= (s.turnAt ??= t + 1)) { const r = Math.random(); s.turnTo = r < 0.12 ? (Math.random() < 0.5 ? -4.2 : 4.2) : (Math.random() * 2 - 1) * 2.2; s.turnAt = t + (Math.abs(s.turnTo) > 3 ? 1.2 : 1.5 + Math.random() * 4); }
  let turn = eat || sleep ? 0 : s.turnTo ?? 0;
  if (s.att) turn = s.att.behind ? 4.2 * (s.q < 0.5 ? 1 : -1) : 0;
  const bob = night && !eat && !sleep && now(s, 'bob', t, 4, 10, 0.9) >= 0 ? Math.sin(t * 16) * 1.4 : 0;   // cabecea de costado
  const lean = !eat && !sleep && now(s, 'lean', t, 5, 14, 1.5) >= 0 ? (s.q < 0.5 ? 1 : -1) : 0;          // ladea la cabeza, curiosa
  const tear = eat ? Math.max(0, Math.sin(t * 6 + s.q * 4)) : 0;
  const air = birdWeather(c, s, t), pant = !sleep && !eat || air.hot > 1 ? air.pant : 0, fluff = Math.max(air.puff * 0.55, (sleep && !air.hot) || now(s, 'fluff', t, 12, 26, 0.8) >= 0 ? 1 : 0) - air.hot * 0.12;
  const hx = spring(s, 'hx', turn + bob + lean * 0.6, 420, 20, dt);       // rápido, con un poquito de rebote
  const hy = spring(s, 'hy', (eat ? 5 - tear * 2.5 : (sleep ? 1.2 : 0) + air.puff * 0.5) + Math.abs(bob) * 0.3, 260, 18, dt);
  const fl = spring(s, 'fl', fluff, 60, 9, dt);
  const breathe = Math.sin(t * (sleep ? 1.3 : 2.4) + s.q * 6) * 0.3;
  const slow = !eat && now(s, 'slow', t, 3, 8, 0.45) >= 0;
  const shut = sleep || (slow && frac(t * 2.2) < 0.5) || blink(s, t, 2.5, 7);
  const back = Math.abs(hx) > 3;                                          // giró tanto que se le ve la nuca
  const key = [Math.round(hx * 2), Math.round(hy * 2), Math.round(fl * 3), Math.round(breathe * 4), shut ? 1 : 0, lean, eat ? Math.round(tear * 2) : 9, air.puff, air.hot, pant > 0.6 ? 2 : pant ? 1 : 0].join(',');
  const W = 26, H = 24, cx = 12, gy = 18;
  const img = bake(s, key, W, H, () => {
    const by = gy - 5 + (eat ? 1 : 0), rx = 3.8 + fl * 0.9 + breathe * 0.3, ry = 4.6 + fl * 0.5 + breathe * 0.3;
    R(cx - 1, gy, 3, 2, OWL.back); px(cx, gy + 1, OWL.dark);              // la cola, que asoma abajo
    voval(cx, by, rx, ry, { base: OWL.body, back: OWL.back, belly: OWL.body });   // el cuerpo
    flesh([[cx, by - 0.6, rx - 1.5], [cx, by + 1.6, rx - 1.7]], { base: OWL.belly }, { fur: { n: 0.35, e: 0.5, s: 1.5 }, bias: 0.25 });   // el pecho claro, de plumón
    for (const [dx, dy] of [[-1, -1], [1, 0], [-2, 1], [0, 2], [2, 2], [-1, 3]]) { px(cx + dx, Math.round(by + dy), OWL.bellyD); if (dy < 2) px(cx + dx, Math.round(by + dy + 1), '#c9a673'); }   // las pintas alargadas
    for (const sd of [-1, 1]) {                                           // las alas plegadas a los costados (se abren un poco al esponjarse), con barras
      const X = cx + sd * (rx - 0.9 + fl * 0.4 + air.hot * 0.35);            // con calor las despega y las deja caer
      voval(X, by + 0.4 + air.hot * 0.3, 1.6, ry - 0.4, { base: OWL.back, back: OWL.body, belly: OWL.dark, bellyAt: 0.55 });
      for (const q of [-1, 1.4]) px(Math.round(X - 0.5 + sd * 0.4), Math.round(by + q), '#c39a66');
    }
    if (eat) { voval(cx, gy - 0.4, 3.4, 1.5, { base: '#8c8478', belly: '#c8c2b4' }); px(cx + 3, gy - 1, '#6a5a50'); line(cx - 3, gy, cx - 5, gy, '#a08a80'); }   // la presa entre las garras
    for (const fx of air.puff && !eat ? [cx + 1] : [cx - 2, cx + 1]) { R(fx, gy, 2, 1, OWL.foot); px(fx - 1, gy, '#b87a22'); }   // las garras agarradas
    const X = cx + hx, Y = by - ry - 1.6 + hy;                            // la cabeza
    voval(X, Y, 3.9 + fl * 0.3, 3.2, { base: OWL.body, back: OWL.back, backAt: -0.5 }, { seam: true });
    if (back) { for (const [dx, dy] of [[-2, -1], [1, 0], [-1, 1], [0, -2]]) px(Math.round(X + dx), Math.round(Y + dy), OWL.dark); return; }
    const lx = Math.round(X - 4 + lean), rx2 = Math.round(X + 3 + lean), ty = Math.round(Y - 3.4);
    px(lx, ty, OWL.back); px(lx, ty + 1, OWL.back); px(rx2, ty, OWL.back); px(rx2, ty + 1, OWL.back);   // los penachos
    const ey = Math.round(Y - 0.6 + lean * 0.4), mx = Math.round(X - 0.5);
    for (const sd of [-1, 1]) {
      const ex = sd < 0 ? mx - 2 : mx + 1;                               // ojos grandes, uno a cada lado del pico
      voval(ex + 1, ey + 1.1, 1.9, 2, OWL.disc, { bias: 0.35 });          // el disco de la cara
      if (shut) R(ex, ey + 1, 2, 1, OWL.dark);
      else { R(ex, ey, 2, 2, OWL.eye); px(sd < 0 ? ex + 1 : ex, ey, '#141018'); px(sd < 0 ? ex + 1 : ex, ey + 1, '#141018'); }
      px(sd < 0 ? ex - 1 : ex + 2, ey - 1, OWL.dark); px(ex + (sd < 0 ? 0 : 1), ey - 1, OWL.back);   // las cejas, en V
    }
    px(mx, ey + 1, OWL.back);
    px(mx, ey + 2, OWL.beak); if (pant) { px(mx, ey + 3, '#a8484a'); if (pant > 0.6) px(mx, ey + 4, OWL.beak); } if (eat && tear > 0.5) px(mx, ey + 3, '#8a2a2a');
  }, OWL.rim);
  const ex = cx + hx, ey = gy - 5 - 4.6 - 1.6 + hy - 0.3;
  return { img, ax: cx, ay: gy, eyes: !shut && !back ? [[Math.round(ex - 2), Math.round(ey)], [Math.round(ex + 2), Math.round(ey)]] : null };
}

export const DEAD = (young, sex) => { const D = duckDef(young); return duckLook(D, sex === 'F', young); };   // el pato muerto (dead.js)
