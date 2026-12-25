// Cuerpos físicos de las aves y el murciélago (ver body.js):
// · posados, caminando o nadando: el mismo esqueleto de dos patas que la gallina (los pies pisan y no patinan, el cuerpo se
//   inclina según la postura, la cabeza va con un resorte adonde mira, la cola con inercia), con el ala plegada encima;
// · el pato nada flotando con las patas que reman, mete la cabeza abajo con la cola para arriba (come), duerme con el pico
//   escondido en el lomo; vuela de costado con las alas que suben y bajan y las puntas que se doblan atrasadas;
// · el águila, el buitre, el búho, la golondrina y el murciélago, en vuelo, vistos de frente: cada ala es un brazo con
//   hombro, muñeca y punta; la mano va atrasada respecto del brazo (un resorte), así al aletear el ala se curva como una
//   de verdad, al planear las puntas se flexionan con el aire, al girar se ladean y en picada se pliegan.
import { newBody, stepBody, paintBody, bodyKey, snout, rot, mix, shade, voval } from './body.js?v=246';
import { motion, bake, now, blink, clamp, frac, PI, R, px, line, oval, tri } from './rig-kit.js?v=246';

// ------------------------------------------------------------- de costado (body.js, dos patas)
const leg2 = (x, o) => [{ x, front: false, near: false, dx: 0.6, dy: o.dy, a: o.a, b: o.b, c: o.c ?? 0.4, w: o.w ?? 1, w2: 1, paw: o.paw ?? 3 },
  { x: x - 0.5, front: false, near: true, dx: 0, dy: o.dy, a: o.a, b: o.b, c: o.c ?? 0.4, w: o.w ?? 1, w2: 1, paw: o.paw ?? 3 }];
function birdHead(o) {
  return (B, P, x, y, a) => {
    const c = P.col, g = B.gape;
    voval(x, y, o.r, o.r * 0.95, c.head);
    if (g > 0.15) snout(x + o.r * 0.6, y + 0.6, a + g * 0.6, o.beak * 0.9, 0.9, 0.6, c.beak);
    const tip = snout(x + o.r * 0.7, y + (o.by ?? 0.2), a - g * 0.2, o.beak, o.bw ?? 1.4, o.bw2 ?? 0.8, c.beak);
    if (o.hook) px(Math.round(tip[0]), Math.round(tip[1] + 1), c.beak);
    const [ix, iy] = rot(a * 0.5, o.eye[0], o.eye[1]);
    if (B.shut) px(Math.round(x + ix), Math.round(y + iy), c.headD ?? c.back); else px(Math.round(x + ix), Math.round(y + iy), o.eyeC ?? '#141018');
    o.extra?.(B, P, x, y, a);
  };
}
function foldWing(B, P) {                                                // el ala plegada sobre el flanco, las puntas pasando la cola
  const [x0, y0] = B.spine[3], [x1, y1] = B.spine[0], r = P.r[2], f = B.fluff ?? 0;
  const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
  const ex = x1 + ux * (P.wingOver ?? 2), ey = y1 + uy * (P.wingOver ?? 2);
  for (let k = 0; k <= 6; k++) { const t = k / 6, w = (1 - t * 0.6) * (r * 0.62 + f); oval(x0 + (ex - x0) * t, y0 + (ey - y0) * t - r * 0.15, Math.max(0.7, w), Math.max(0.6, w * 0.72), P.col.wing); }
  if (P.col.spec) R(Math.round(x0 + dx * 0.55), Math.round(y0 + dy * 0.55), 2, 1, P.col.spec);
}
// ala de costado en vuelo (el pato): sube y baja desde el hombro, la mano atrasada
function sideWing(B, P, far) {
  const [sx, sy] = B.spine[2], w = B.wing ?? 0, k = (w + 1) / 2;         // w: -1 arriba … 1 abajo
  const a = -1.9 + k * 3.1, a2 = (B.wingH ?? a), L1 = P.wing[0], L2 = P.wing[1];
  const wx = sx + Math.cos(a) * L1 - 1, wy = sy - P.r[2] * 0.5 + Math.sin(a) * L1, tx = wx + Math.cos(a2 + 0.5) * L2 - 2, ty = wy + Math.sin(a2 + 0.3) * L2;
  const c = far ? shade(P.col.wing, 0.7) : P.col.wing, ox = far ? 1 : 0;
  tri(sx + ox, sy - P.r[2] * 0.5, wx + ox, wy, tx + ox, ty, c);
  tri(sx + ox, sy - P.r[2] * 0.5, tx + ox, ty, sx - 4 + ox, sy - P.r[2] * 0.3, c);
  line(wx + ox, wy, tx + ox, ty, shade(c, 0.75), 1); line(sx + ox, sy - P.r[2] * 0.5, wx + ox, wy, mix(c, '#ffffff', 0.25), 1);   // el borde de adelante, más claro
  if (!far && P.col.spec) px(Math.round((sx + wx) / 2), Math.round((sy + wy) / 2), P.col.spec);
}

const DUCK_TAIL = { rest: [-2.7, -2.5], run: [-2.9, -2.8], up: [-1.7, -1.5] };
const duckPal = (F, young) => young
  ? { base: '#f2d060', back: '#d8b040', belly: '#f8e8a0', head: '#f2d060', headD: '#c8a040', beak: '#e8883a', far: '#d8702a', near: '#e8883a', paw: '#e8883a', farPaw: '#c8702a', wing: '#e8c050', rim: '#8a6a20' }
  : F ? { base: '#9a7650', back: '#6e5232', belly: '#c8a878', head: '#8a6a48', headD: '#6a4a30', beak: '#c8a050', far: '#c8702a', near: '#e8883a', paw: '#e8883a', farPaw: '#c8702a', wing: '#7e6040', spec: '#3a5ab0', rim: '#4a3420' }
    : { base: '#b8b2a6', back: '#8a857a', belly: '#d8d4c8', head: '#2e6a3a', headD: '#1e4a2a', beak: '#e8c040', far: '#c8702a', near: '#e8883a', paw: '#e8883a', farPaw: '#c8702a', wing: '#8a857a', spec: '#3a5ab0', chest: '#7a4a32', rim: '#4a463e' };
const DUCK = {
  hipX: -3, shX: 3.5, hipH: 4.6, shH: 5.4, r: [3.2, 3.6, 3.6, 3.1], neck: [1, -2.4], neckR: 1.4, headR: 2,
  legs: leg2(0, { dy: 2.4, a: 1.6, b: 1.6, paw: 3 }), wing: [5, 6],
  gaits: { walk: { duty: 0.6, offs: [0, 0.5], stride: 3, lift: 1, bob: 0.6 }, run: { duty: 0.5, offs: [0, 0.5], stride: 4.5, lift: 1.4, bob: 0.8 } },
  tail: { root: [-3.2, -1.4], n: 2, len: 1.5, w: [3, 2], rest: DUCK_TAIL.rest, k: 12, grav: 8, col: () => null },
  pose: {
    stand: { h: 1, f: 1, head: [1.5, -2.5], snout: 0.1 }, walk: { h: 1, f: 1, head: [2, -2], snout: 0.15 },
    run: { h: 0.95, f: 1, head: [3, -1], snout: 0.05, fast: true },
    peck: { h: 1, f: 0.8, head: [3, 8], snout: 1.2, ground: true, fast: true },
    swim: { h: 0.62, f: 0.68, legs: 'paddle', head: [1.5, -2.5], snout: 0.1 },
    dabble: { h: 1.25, f: 0.15, legs: 'paddle', head: [3, 5], snout: 1.4, tail: DUCK_TAIL.up },   // cabeza abajo, cola arriba
    back: { h: 0.62, f: 0.68, legs: 'paddle', head: [-0.5, -2.2], snout: 3.0 },   // mira para atrás
    preen: { h: 0.62, f: 0.68, legs: 'paddle', head: [-1.5, 0], snout: 2.4 },     // se acicala el lomo
    sleep: { h: 0.62, f: 0.64, legs: 'paddle', head: [-2.5, 0.3], snout: 2.8 },   // el pico escondido en el lomo
    sleepL: { h: 0.45, f: 0.48, legs: 'fold', head: [-2.5, 0.3], snout: 2.8 },
    brood: { h: 0.45, f: 0.5, legs: 'fold', head: [1.5, -2], snout: 0.1 },
    hurt: { h: 0.62, f: 0.55, head: [2, -2.4], snout: 0.1, tail: [-3.0, 3.1] },
    fly: { h: 1.4, f: 1.45, legs: 'tuck', head: [3.5, 0.5], snout: 0, tail: [-3.0, -3.1] },
  },
  head: birdHead({ r: 2, beak: 2.4, bw: 1.6, bw2: 1.2, eye: [0.4, -0.6], extra: (B, P, x, y) => { if (P.col.chest) R(Math.round(x - 1), Math.round(y + 1.8), 2, 1, '#f4f1ea'); } }),   // el collar blanco del macho
  over: (B, P) => {
    if (P.col.chest) { const [x, y] = B.spine[3]; oval(x + 0.8, y + 0.6, 2.2, 2.4, P.col.chest); }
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
    head: birdHead({ r: 1.7, beak: 1.4, bw: 1.1, bw2: 0.8, eye: [0.4, -0.5] }), wingOver: 0,
    over: (B, P) => foldWing(B, P), under: null };
  DSCALE.set('y', D);
  return D;
}
export function duckBody(c, s, t, o) {
  const young = !!c.young, F = c.sex === 'F', P0 = duckDef(young);
  if (!s.body || s.young !== young) { s.body = newBody(P0); s.young = young; s.P = null; }
  if (!s.P) s.P = { ...P0, col: duckPal(F, young) };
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
  const face = c.face ?? 1;
  if (s.face !== face) { s.face = face; B.legs.forEach((L, i) => { L.plant = B.trk + P.legs[i].x; L.air = false; }); }
  if (flying) { s.fl = (s.fl ?? 0) + s.dt * 3.4; B.wing = Math.sin(s.fl * PI * 2); B.wingH = (B.wingH ?? 0) + ((-1.9 + (B.wing + 1) / 2 * 3.1) - (B.wingH ?? 0)) * Math.min(1, s.dt * 14); }
  B.hurt = mode === 'hurt';
  if (B.hurt) { const u = now(s, 'flop', t, 0.7, 1.8, 0.7) >= 0; B.wing = u ? 0.1 + Math.sin(t * 30) * 0.5 : 0.95; B.wingH = u ? 0.6 + Math.sin(t * 30 - 0.6) * 0.8 : 1.5; }   // el ala arrastrando por el suelo, y aletazos que no sirven
  let look = [0, 0, 0];
  if (mode === 'swim' && moving) look = [Math.sin(s.dist * 32 / 3) > 0 ? 0.6 : 0, 0, 0];   // cabecea con cada palada
  if (mode === 'walk') look = [0, 0, Math.sin(B.ph * PI * 2) * 0.15];  // se bambolea
  if (mode === 'preen') look = [0, Math.sin(t * 11) > 0 ? 0.6 : 0, 0];
  if (mode === 'swim' && now(s, 'wag', t, 5, 14, 0.35) >= 0) B.swish = Math.sin(t * 40) > 0 ? 0.5 : -0.5;
  const wet = !c.land && !flying;
  stepBody(B, P, { mode, step: s.step / (young ? 0.55 : 1), v: s.v * 32, run: mode === 'run', slope: c.land ? o?.slope ?? 0 : 0, look, gape: 0, tear: 0, wet: wet && mode !== 'dabble' }, s.dt);
  B.shut = mode === 'sleep' || mode === 'sleepL' || blink(s, t, 2, 7);
  const W = young ? 18 : 30, H = young ? 14 : 24, ox = W / 2, oy = young ? 12 : 20;
  const key = bodyKey(B) + (B.shut ? 1 : 0) + mode + (flying || B.hurt ? Math.round(B.wing * 4) + ',' + Math.round(B.wingH * 4) : '');
  const img = bake(s, key, W, H, () => paintBody(B, P, ox, oy, { over: () => P.over?.(B, P), under: () => P.under?.(B, P) }), P.col.rim);
  if (flying) return { img, ax: ox, ay: oy };
  if (c.land) return { img, ax: ox, ay: oy };
  return { img, ax: ox, ay: oy - Math.round(young ? 1.5 : 2.5), water: true };   // en el agua: la línea del agua por la panza
}

// rapaces y golondrina posadas (de costado)
const EAG_TAIL = { rest: [2.0, 1.95, 1.9] };
const EAGLE_P = {
  hipX: -1.5, shX: 2.5, hipH: 5, shH: 9.5, r: [2.8, 3.3, 3.6, 3.3], neck: [1, -1.8], neckR: 2, headR: 2.4, wingOver: 3,
  legs: leg2(0.5, { dy: 2, a: 1.8, b: 1.8, c: 0.4, w: 2, paw: 3 }),
  gaits: { walk: { duty: 0.6, offs: [0, 0.5], stride: 3, lift: 1.2, bob: 0.5 }, run: { duty: 0.5, offs: [0, 0.5], stride: 4, lift: 1.6, bob: 0.8 } },
  tail: { root: [-2.6, 1.6], n: 3, len: 2, w: [3, 3, 2], rest: EAG_TAIL.rest, k: 10, grav: 10 },
  pose: { stand: { h: 1, f: 1, head: [1.5, -2], snout: 0.25 }, walk: { h: 1, f: 0.95, head: [2, -1.5], snout: 0.3 },
    back: { h: 1, f: 1, head: [-0.5, -2], snout: 2.9 }, down: { h: 1, f: 0.9, head: [2.5, 0], snout: 0.8 },
    eat: { h: 0.9, f: 0.72, head: [3, 6], snout: 1.1, ground: true, fast: true }, rouse: { h: 1, f: 1, head: [1.5, -2], snout: 0.25 } },
  head: birdHead({ r: 2.3, beak: 1.8, bw: 1.6, bw2: 1, hook: true, eye: [0.6, -0.7] }),
  over: (B, P) => { foldWing(B, P); if (B.rouse) { const [x, y] = B.spine[2]; oval(x - 1, y, P.r[2] + 1.4, P.r[2] + 0.6, P.col.wing); } },
};
const EAGLE_COL = { base: '#6a4224', back: '#4a2e18', belly: '#8a5a32', head: '#f4f1ea', headD: '#cfd2d6', beak: '#e8a83a', far: '#4a2e18', near: '#5a3820', paw: '#e8a83a', farPaw: '#c88a2a', wing: '#5a3820', rim: '#2e1c10', neck: '#f4f1ea' };
const VULT_P = { ...EAGLE_P, shH: 8, neck: [1.5, -0.5], neckR: 1.4, headR: 1.8,
  pose: { ...EAGLE_P.pose, stand: { h: 1, f: 1, head: [2.5, 0.5], snout: 0.4 }, walk: { h: 1, f: 0.95, head: [3, 1], snout: 0.5 }, eat: { h: 0.9, f: 0.65, head: [3, 7], snout: 1.2, ground: true, fast: true },
    wait: { h: 1, f: 1, head: [2.5, 0.5], snout: 0.4 } },
  head: birdHead({ r: 1.8, beak: 1.6, bw: 1.2, bw2: 0.9, hook: true, eye: [0.5, -0.5] }),
  over: (B, P) => { const [x, y] = B.spine[3]; oval(x + 0.5, y - P.r[3] + 1, 2.2, 1.4, '#ece6da'); foldWing(B, P); if (B.rouse) { const [x2, y2] = B.spine[2]; oval(x2 - 1, y2, P.r[2] + 1.6, P.r[2] + 0.8, P.col.wing); } } };   // el collar blanco; abre las alas al sol
const VULT_COL = { base: '#262020', back: '#141018', belly: '#3a3232', head: '#d8968a', headD: '#b87a70', beak: '#ece6da', far: '#8a7a70', near: '#a89890', paw: '#a89890', farPaw: '#8a7a70', wing: '#1e1818', rim: '#0e0a0c', neck: '#d8968a' };
const SW_P = { hipX: -1.5, shX: 2, hipH: 2.2, shH: 3, r: [1.5, 1.8, 1.9, 1.7], neck: [0.8, -1.2], neckR: 1.1, headR: 1.5, wingOver: 4,
  legs: leg2(0.3, { dy: 1.2, a: 0.8, b: 0.6, c: 0.2, paw: 2 }),
  gaits: { walk: { duty: 0.6, offs: [0, 0.5], stride: 1.5, lift: 0.6, bob: 0.2 }, run: { duty: 0.6, offs: [0, 0.5], stride: 1.5, lift: 0.6, bob: 0.2 } },
  tail: { root: [-1.6, -0.4], n: 3, len: 1.6, w: [1, 1, 1], rest: [3.0, 3.0, 2.95], k: 10, grav: 5 },
  pose: { stand: { h: 1, f: 1, head: [1, -0.5], snout: 0.05 }, back: { h: 1, f: 1, head: [-0.3, -0.8], snout: 2.9 }, preen: { h: 1, f: 1, head: [-0.5, 0.5], snout: 2.2 } },
  head: birdHead({ r: 1.5, beak: 0.9, bw: 0.9, bw2: 0.6, eye: [0.4, -0.4], extra: (B, P, x, y) => px(Math.round(x + 0.5), Math.round(y + 1.2), '#d04a3a') }),   // la garganta roja
  over: (B, P) => { foldWing(B, P); const T = B.tail; line(T[1].x, T[1].y + 1, T[3].x - 1, T[3].y + 1.5, P.col.back, 1); },   // la cola en tijera
};
const SW_COL = { base: '#1e2e6a', back: '#141c48', belly: '#e8e4dc', head: '#1e2e6a', headD: '#141c48', beak: '#141018', far: '#141018', near: '#262030', paw: '#262030', farPaw: '#141018', wing: '#141c48', rim: '#0a0e28', bellyAt: 0.2 };
function perched(c, s, t, o, P0, COL, mode, extra) {
  if (!s.body) s.body = newBody(P0);
  if (!s.P) s.P = { ...P0, col: COL };
  const P = s.P, B = s.body, face = c.face ?? 1;
  if (s.face !== face) { s.face = face; B.legs.forEach((L, i) => { L.plant = B.trk + P.legs[i].x; L.air = false; }); }
  stepBody(B, P, { mode, step: s.step, v: s.v * 32, slope: 0, look: extra?.look ?? [0, 0, 0], tear: extra?.tear ?? 0, gape: 0 }, s.dt);
  B.shut = blink(s, t, 2, 6); B.rouse = !!extra?.rouse;
  const W = extra?.W ?? 30, H = extra?.H ?? 26, ox = W / 2, oy = H - 2;
  const key = bodyKey(B) + (B.shut ? 1 : 0) + (B.rouse ? 1 : 0) + mode;
  const img = bake(s, key, W, H, () => paintBody(B, P, ox, oy, { over: () => { if (mode === 'eat') carrion(B, ox, oy); P.over?.(B, P); } }), COL.rim);
  return { img, ax: ox, ay: oy };
}
function carrion(B, ox, oy) { const x = Math.round(B.head[0] + 1); R(ox + x - 3, oy - 2, 7, 2, '#6a4a2a'); R(ox + x - 2, oy - 2, 4, 1, '#b5523e'); }   // la presa o la carroña, en el suelo

// ------------------------------------------------------------- en vuelo, de frente
// sp: { body: [rx, ry], arm, hand, chord, col: { body, belly, wing, wing2, tip, head }, head(x, y, s), tail(x, y, s), membrane }
const FLY = {
  eagle: { body: [2.2, 3.4], arm: 5, hand: 6, chord: 3, col: { body: '#6a4224', belly: '#8a5a32', wing: '#5a3820', wing2: '#4a2e18', tip: '#2e1c10' },
    head: (x, y) => { oval(x, y - 1, 1.8, 1.6, '#f4f1ea'); px(x, y, '#e8a83a'); px(x - 1, y - 1, '#141018'); px(x + 1, y - 1, '#141018'); }, tail: (x, y) => tri(x - 2, y, x + 2, y, x, y + 3.5, '#cfd2d6') },
  vulture: { body: [2.2, 3.2], arm: 5.5, hand: 6.5, chord: 3.5, col: { body: '#262020', belly: '#3a3232', wing: '#1e1818', wing2: '#141018', tip: '#a89890' },
    head: (x, y) => { oval(x, y, 1.4, 1.3, '#d8968a'); px(x, y + 1, '#ece6da'); }, tail: (x, y) => tri(x - 1.5, y, x + 1.5, y, x, y + 2.5, '#1e1818') },
  owl: { body: [2.4, 3], arm: 4.5, hand: 5, chord: 3, col: { body: '#8a5a32', belly: '#e8d0a0', wing: '#8a5a32', wing2: '#6a4224', tip: '#4a2e18' },
    head: (x, y) => { oval(x, y - 0.5, 2.2, 2, '#8a5a32'); oval(x, y, 1.6, 1.3, '#e8d0a0'); px(x - 1, y - 0.5, '#e8a83a'); px(x + 1, y - 0.5, '#e8a83a'); px(x, y + 0.6, '#c8a878'); }, tail: (x, y) => R(x - 1, y, 3, 2, '#6a4224') },
  swallow: { body: [1.2, 2.4], arm: 3, hand: 5, chord: 1.6, col: { body: '#1e2e6a', belly: '#e8e4dc', wing: '#1e2e6a', wing2: '#141c48', tip: '#0a0e28' },
    head: (x, y) => { oval(x, y, 1.2, 1.1, '#1e2e6a'); px(x, y + 1, '#d04a3a'); }, tail: (x, y) => { line(x - 0.5, y, x - 2, y + 4, '#141c48', 1); line(x + 0.5, y, x + 2, y + 4, '#141c48', 1); } },
  bat: { body: [1.4, 2.4], arm: 3.4, hand: 4.6, chord: 3.5, membrane: true, col: { body: '#4a3a3a', belly: '#6a5450', wing: '#3a2c2e', wing2: '#2a2022', tip: '#1a1214' },
    head: (x, y) => { oval(x, y, 1.3, 1.2, '#4a3a3a'); px(x - 1, y - 2, '#4a3a3a'); px(x + 1, y - 2, '#4a3a3a'); px(x, y, '#141018'); }, tail: null },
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
  const key0 = [];
  for (let k = 0; k < 2; k++) {
    const side = k ? 1 : -1, target = base + flapV + glideFlex + bank * side;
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
    if (F.tail) F.tail(cx, cy + ry - 0.5, s);
    for (let k = 0; k < 2; k++) {
      const side = k ? 1 : -1, e = s.wE[k], h = e + s.wH[k];
      const fold = ctl.dive ? 0.45 : 1;
      const sx = cx + side * (rx - 0.5), sy = cy - 1;
      const wx = sx + side * Math.cos(e) * F.arm, wy = sy - Math.sin(e) * F.arm;
      const tx = wx + side * Math.cos(h) * F.hand * fold, ty = wy - Math.sin(h) * F.hand * fold + (ctl.dive ? 2 : 0);
      const ch = F.chord, bx = sx, by = sy + ch, mx = wx - side * 0.6, my = wy + ch * 0.75;
      tri(sx, sy, wx, wy, mx, my, C.wing); tri(sx, sy, mx, my, bx, by, C.wing);
      tri(wx, wy, tx, ty, mx, my, C.wing2);
      line(sx, sy, wx, wy, C.wing, 2);
      if (F.membrane) { line(wx, wy, tx, ty, C.tip, 1); line(wx, wy, (tx + mx) / 2, (ty + my) / 2 + 1, C.tip, 1); line(wx, wy, mx - side, my + 1, C.tip, 1); }   // los dedos
      else for (let f = 0; f < 3; f++) { const a = Math.atan2(ty - wy, tx - wx) + side * 0.22 * f; line(wx, wy, wx + Math.cos(a) * F.hand * fold * (1 - f * 0.12), wy + Math.sin(a) * F.hand * fold * (1 - f * 0.12) + f * 0.4, C.tip, 1); }   // las plumas de la punta, abiertas
    }
    oval(cx, cy, rx, ry, C.body); oval(cx, cy + 1, rx * 0.6, ry * 0.6, C.belly);
    if (ctl.swoop) { line(cx - 1, cy + ry - 1, cx - 1.5, cy + ry + 2.5, '#e8a83a', 1); line(cx + 1, cy + ry - 1, cx + 1.5, cy + ry + 2.5, '#e8a83a', 1); }   // las garras adelante
    F.head(Math.round(cx), Math.round(cy - ry - 0.5), s);
  }, shade(F.col.wing2, 0.6));
  return { img, ax: cx, ay: cy + 3 };
}

// ------------------------------------------------------------- a quién le toca qué
const sgn = v => (v > 0 ? 1 : v < 0 ? -1 : 0);
function turning(s) {
  const a = Math.atan2(s.vz, s.vx);
  let d = a - (s.hd ?? a);
  if (d > PI) d -= 2 * PI; else if (d < -PI) d += 2 * PI;
  s.hd = a;
  s.turn = (s.turn ?? 0) + ((s.dt > 0 ? d / s.dt : 0) - (s.turn ?? 0)) * Math.min(1, s.dt * 3);
  return s.turn;
}
export function raptorBody(c, s, t) {
  const vul = c.k === 'vulture', perch = vul ? c.s === 'nest' || c.s === 'eat' || c.s === 'wait' || (c.s === 'home' && s.z < 0.5) || (c.s === 'down' && s.z < 0.5) : c.s === 'nest' || c.s === 'eat';
  if (vul && c.sun && c.s === 'nest') return flyBody(c, s, t, 'vulture', { hz: 0, amp: 0.8, dive: false, turn: 0, glide: 0.5 });   // al sol de la mañana, con las alas abiertas de par en par
  if (!perch) {
    const climbing = c.s === 'climb' || (c.s === 'home' && s.vz > 0.05) || (!vul && c.s === 'home');
    return flyBody(c, s, t, vul ? 'vulture' : 'eagle', { hz: climbing ? (vul ? 1.6 : 2.2) : 0, amp: 0.8, dive: !vul && c.s === 'dive', turn: turning(s), glide: 1.2 });
  }
  let mode = c.s === 'eat' ? 'eat' : c.s === 'wait' ? 'wait' : 'stand';
  if (mode === 'stand' && now(s, 'back', t, 3, 9, 1.4) >= 0) mode = 'back';
  else if (mode === 'stand' && now(s, 'down', t, 4, 11, 1.2) >= 0) mode = 'down';
  const tear = mode === 'eat' ? Math.max(0, Math.sin(t * (vul ? 9 : 6) + s.q * 4)) : 0;
  const rouse = c.s === 'wait' || now(s, 'rouse', t, 14, 30, 0.6) >= 0;
  return perched(c, s, t, null, vul ? VULT_P : EAGLE_P, vul ? VULT_COL : EAGLE_COL, mode, { tear, rouse, W: 32, H: 26 });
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
const OWL = { body: '#8a5a32', back: '#6a4224', dark: '#4a2e18', belly: '#e8d0a0', bellyD: '#c8a878', disc: '#e8d8b8', eye: '#f2c040', beak: '#c8a878', foot: '#e8a83a', rim: '#3a2414' };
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
  const fluff = sleep ? 1 : now(s, 'fluff', t, 12, 26, 0.8) >= 0 ? 1 : 0;
  const hx = spring(s, 'hx', turn + bob + lean * 0.6, 420, 20, dt);       // rápido, con un poquito de rebote
  const hy = spring(s, 'hy', (eat ? 5 - tear * 2.5 : sleep ? 1.2 : 0) + Math.abs(bob) * 0.3, 260, 18, dt);
  const fl = spring(s, 'fl', fluff, 60, 9, dt);
  const breathe = Math.sin(t * (sleep ? 1.3 : 2.4) + s.q * 6) * 0.3;
  const slow = !eat && now(s, 'slow', t, 3, 8, 0.45) >= 0;
  const shut = sleep || (slow && frac(t * 2.2) < 0.5) || blink(s, t, 2.5, 7);
  const back = Math.abs(hx) > 3;                                          // giró tanto que se le ve la nuca
  const key = [Math.round(hx * 2), Math.round(hy * 2), Math.round(fl * 3), Math.round(breathe * 4), shut ? 1 : 0, lean, eat ? Math.round(tear * 2) : 9].join(',');
  const W = 26, H = 24, cx = 12, gy = 18;
  const img = bake(s, key, W, H, () => {
    const by = gy - 5 + (eat ? 1 : 0), rx = 3.8 + fl * 0.9 + breathe * 0.3, ry = 4.6 + fl * 0.5 + breathe * 0.3;
    R(cx - 1, gy, 3, 2, OWL.back); px(cx, gy + 1, OWL.dark);              // la cola, que asoma abajo
    oval(cx, by, rx, ry, OWL.body);                                       // el cuerpo
    oval(cx, by + 1, rx - 1.6, ry - 1.4, OWL.belly);                      // el pecho claro, con pintas
    for (const [dx, dy] of [[-1, 0], [1, 1], [-1, 2], [1, 3], [0, -1]]) px(cx + dx, Math.round(by + dy), OWL.bellyD);
    for (const sd of [-1, 1]) {                                           // las alas plegadas a los costados (se abren un poco al esponjarse)
      oval(cx + sd * (rx - 0.8 + fl * 0.4), by + 0.5, 1.4, ry - 0.6, OWL.back);
      px(Math.round(cx + sd * (rx - 0.6)), Math.round(by + ry - 1.5), OWL.dark);
    }
    if (eat) { R(cx - 3, gy - 1, 6, 2, '#958f84'); px(cx + 2, gy - 1, '#c8c2b4'); px(cx - 3, gy, '#6a5a50'); }   // la presa entre las garras
    for (const fx of [cx - 2, cx + 1]) { R(fx, gy, 2, 1, OWL.foot); px(fx - 1, gy, OWL.foot); }   // las garras agarradas
    const X = cx + hx, Y = by - ry - 1.6 + hy;                            // la cabeza
    oval(X, Y, 3.4 + fl * 0.3, 2.9, OWL.body);
    if (back) { px(Math.round(X - 1), Math.round(Y - 1), OWL.dark); px(Math.round(X + 1), Math.round(Y), OWL.dark); px(Math.round(X), Math.round(Y + 1), OWL.dark); return; }
    const lx = Math.round(X - 3 + lean), rx2 = Math.round(X + 2 + lean), ty = Math.round(Y - 3);
    px(lx, ty, OWL.back); px(rx2, ty, OWL.back);                          // los penachos
    const ey = Math.round(Y - 0.3 + lean * 0.4);
    for (const sd of [-1, 1]) {
      const ex = Math.round(X + sd * 1.5 + (sd < 0 ? -0.5 : 0));
      oval(ex + 0.5, ey + 0.5, 1.3, 1.2, OWL.disc);                       // el disco de la cara
      if (shut) R(ex, ey, 2, 1, OWL.back);
      else { px(ex, ey, OWL.eye); px(ex + (sd < 0 ? 1 : 0), ey, '#141018'); px(ex + (sd < 0 ? 0 : 1), ey, OWL.eye); }
    }
    px(Math.round(X), ey + 1, OWL.beak); if (eat && tear > 0.5) px(Math.round(X), ey + 2, '#6a2a2a');
  }, OWL.rim);
  const ex = cx + hx, ey = gy - 5 - 4.6 - 1.6 + hy - 0.3;
  return { img, ax: cx, ay: gy, eyes: !shut && !back ? [[Math.round(ex - 2), Math.round(ey)], [Math.round(ex + 2), Math.round(ey)]] : null };
}

export const DEAD = (young, sex) => { const D = duckDef(young); return { ...D, col: duckPal(sex === 'F', young) }; };   // el pato muerto (dead.js)
