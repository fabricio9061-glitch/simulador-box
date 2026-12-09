// El yaguareté y el oso hormiguero, armados por partes a partir de su dibujo (cabeza, cuerpo, cola) con las patas y la
// cola hechas a mano en cada cuadro, según lo que hacen (ver critter-rig.js):
// · el yaguareté camina con paso de gato (una pata por vez, la cabeza cabeceando y la cola en S que se balancea); acecha
//   agachado, con la cabeza baja, pasitos cortos y la punta de la cola temblando; al saltar sobre la presa sale al galope
//   con la cola tiesa y se estira en el aire; trepa y baja de los árboles abrazado al tronco; echado en una rama deja la
//   cola colgando que se mece sola, respira, mueve las orejas, bosteza y se duerme con la cabeza en las patas; comiendo
//   desgarra la presa a tirones;
// · el cachorro trota detrás de la madre con la colita parada y, cuando ella para, juega: se agazapa y salta;
// · el oso hormiguero camina despacio sobre los nudillos, balanceando la cola peluda y barriendo el suelo con el hocico;
//   en el hormiguero rasca con la garra y mete el hocico sacando la lengua sin parar; duerme hecho un bollo tapado con la cola.
import { JAGUAR2, ANTEATER2 } from './critter-art.js';
import { C, PI, clamp, frac, q, R, px, line, limb, chain, stamp, warp, tilt, bake, now, blink, spring, foot, stepOn } from './rig-kit.js';

const sub = (rows, x0, x1, y0, y1) => rows.slice(y0, y1 + 1).map(r => r.slice(x0, x1 + 1));
const blank = (rows, x0, x1, y0, y1) => rows.map((r, j) => (j < y0 || j > y1 ? r : r.slice(0, x0) + '.'.repeat(x1 - x0 + 1) + r.slice(x1 + 1)));
const legsOf = (G, ph) => G.offs.map(o => foot(ph, o, G.duty, G.stride, G.lift).map(v => Math.round(v)));
const tq = T => T.map(v => q(v, 6));

// ---- yaguareté ----
const JS = JAGUAR2.stand, JR = JAGUAR2.rest;
const J_HEAD = sub(JS, 22, 30, 0, 7), J_BODY = sub(JS, 6, 24, 4, 11);   // la cabeza (con el cuello) y el cuerpo, del anca al pecho
const J_RHEAD = sub(JR, 22, 30, 0, 6), J_RBODY = blank(blank(JR, 22, 30, 0, 6), 0, 4, 0, 9);   // echado (sin la cabeza ni la cola)
const JW = 46, JH = 35, JOX = 6, JOY = 8;                                 // el dibujo parado va en (JOX, JOY)
const J_LEGS = [{ x: 7.5, near: false }, { x: 10.5, near: true }, { x: 19.5, near: false }, { x: 22.5, near: true }];   // traseras y delanteras (lejos, cerca)
const J_WALK = { duty: 0.62, offs: [0, 0.5, 0.25, 0.75], stride: 5, lift: 1.5 };
const J_STALK = { duty: 0.78, offs: [0, 0.5, 0.25, 0.75], stride: 3, lift: 1 };
const J_GALLOP = { duty: 0.4, offs: [0, 0.12, 0.5, 0.62], stride: 10, lift: 3 };
// La cola (ángulos de cada tramo: 0 a la derecha, PI/2 abajo, PI a la izquierda) según la pose.
const J_TAIL = {
  walk: [3.05, 2.2, 1.85, 1.65, 1.0, 0.2],                                // sale para atrás, cuelga y la punta se enrosca para arriba
  stalk: [3.0, 2.95, 2.9, 2.85, 2.7, 2.4],                                // baja y estirada atrás
  run: [3.35, 3.3, 3.25, 3.2, 3.2, 3.3],                                  // tiesa, para equilibrarse
  hang: [2.7, 2.0, 1.75, 1.6, 1.5, 1.45],                                 // colgando de la rama
  lie: [2.6, 2.9, 3.05, 3.1, 3.5, 4.1],                                   // apoyada en el suelo, la punta enroscada
};
const J_RINGS = ['Y', '1', 'Y', 'K', 'Y', 'K'], J_LENS = [2.5, 2, 2, 2, 1.8, 1.8];

function jTail(x, y, shape, T, k = 1) {
  let px0 = x, py0 = y;
  shape.forEach((a0, i) => {
    const a = a0 + (T[i] ?? 0) * k, len = J_LENS[i], nx = px0 + Math.cos(a) * len, ny = py0 + Math.sin(a) * len;
    line(px0, py0, nx, ny, C[J_RINGS[i]], i < 2 ? 2 : 1);
    px0 = nx; py0 = ny;
  });
}
function jLeg(L, hx, hy, fx, fy, len, bend) {                            // pata de dos píxeles de ancho, con la mancha y la mano
  const col = L.near ? C.Y : C[1];
  const [kx, ky] = limb(hx, hy, fx, fy - 1, len, bend, col, 2);
  if (L.near) px(Math.round(kx - 0.5), Math.round(ky), C.K);
  R(Math.round(fx - 0.5), Math.round(fy), 2, 1, L.near ? C.v : C.N);
}
function jEye(x, y, eyes) {
  if (eyes === 'open') { px(x, y, C.k); px(x + 1, y, C.H); }
  else if (eyes === 'sleepy') { px(x, y, C.k); px(x + 1, y, C.k); }
  else { px(x, y, C.K); px(x + 1, y, C.K); }
}

export function jaguarDraw(c, s, t) {
  if (c.young) return cubDraw(c, s, t);
  const st = c.s, moving = s.v > 0.04 || Math.abs(s.vz) > 0.04, P = { a: 'stand', by: 0, tk: 0, hx: 0, hy: 0, eyes: 'open', mouth: 0, ear: 0, legs: null, tail: 'walk', b: 0, tear: 0 };
  if (st === 'rest') P.a = 'rest';
  else if (st === 'eat') P.a = 'eat';
  else if (st === 'climb' && moving) P.a = 'climb';
  else if (st === 'down' && moving && s.z > 0.05) P.a = 'down';
  else if (st === 'pounce') P.a = s.z > 0.12 || s.vz > 0.2 ? 'leap' : 'run';
  else if (st === 'stalk') P.a = 'stalk';
  else if (moving) P.a = 'walk';
  const a = P.a;
  // la cola: se balancea sola, se queda atrás al arrancar, y en la punta tiembla al acechar
  const T = spring(s, Math.sin(t * (0.9 + s.q * 0.4) + s.q * 7) * (a === 'rest' ? 0.12 : 0.2), -s.ax * 0.03 * (c.face ?? 1));
  P.T = tq(T);
  if (a === 'walk' || a === 'stalk' || a === 'run') {
    const G = a === 'run' ? J_GALLOP : a === 'stalk' ? J_STALK : J_WALK;
    stepOn(s, G.stride / G.duty, a === 'run' ? 4 : 2.5);
    P.legs = legsOf(G, s.ph);
    if (a === 'walk') { P.by = Math.round(0.5 - 0.5 * Math.cos(s.ph * PI * 4)); P.hy = Math.round(0.5 + 0.5 * Math.sin(s.ph * PI * 4)); }   // el lomo sube y baja; la cabeza cabecea a destiempo
    else if (a === 'stalk') { P.by = 2; P.hy = 1; P.hx = 1; P.tail = 'stalk'; if (Math.sin(t * 9 + s.q * 5) > 0.4) P.T = P.T.map((v, i) => (i >= 4 ? v + 0.5 : v)); }
    else { P.tk = q(Math.sin(s.ph * PI * 2) * 0.06, 50); P.by = -Math.round(Math.max(0, Math.sin(s.ph * PI * 2 + 0.6)) * 2); P.hy = 1; P.hx = 1; P.tail = 'run'; }
  } else if (a === 'leap') {                                              // estirado en el aire: las manos adelante, las patas atrás
    P.legs = [[-4, 2], [-5, 2], [4, 3], [5, 3]]; P.tk = s.vz > 0 ? -0.08 : 0.06; P.tail = 'run'; P.mouth = 1; P.hx = 1;
  } else if (a === 'climb' || a === 'down') {                             // abrazado al tronco, mano tras mano según lo que sube o baja
    s.cp = (s.cp ?? 0) + clamp(Math.abs(s.vz) * s.dt * 32 / 8, 0, s.dt * 3);
    P.legs = legsOf(J_WALK, s.cp); P.tk = a === 'climb' ? -0.42 : 0.38; P.tail = a === 'climb' ? 'hang' : 'run';
  } else if (a === 'rest') {                                              // echado: respira, mueve las orejas, bosteza, se duerme
    const branch = s.z > 0.3;
    P.tail = branch ? 'hang' : 'lie';
    P.b = Math.sin(t * 1.1 + s.q * 5) > 0.2 ? 1 : 0;
    const doze = now(s, 'doze', t, 6, 16, 8) >= 0;
    if (doze) { P.eyes = 'shut'; P.hy = 1; P.hx = 1; }
    else {
      P.eyes = blink(s, t, 1.5, 4) ? 'shut' : 'sleepy';
      const yawn = now(s, 'yawn', t, 14, 34, 1.4);
      if (yawn >= 0) { P.mouth = yawn > 0.15 && yawn < 0.85 ? 1 : 0; P.hy = -1; P.eyes = 'shut'; }
      else if (now(s, 'lift', t, 3, 9, 2) >= 0) { P.hy = -1; P.eyes = 'open'; }   // levanta la cabeza: algo oyó
      else if (now(s, 'lick', t, 9, 22, 1.6) >= 0) { P.hy = 1; P.hx = 1; P.mouth = Math.sin(t * 12) > 0 ? 2 : 0; }   // se lame la pata
    }
    P.ear = now(s, 'ear', t, 2, 7, 0.2) >= 0 ? 1 : 0;
  } else if (a === 'eat') {                                               // agazapado sobre la presa, la cabeza baja sobre ella: desgarra a tirones
    P.tail = 'stalk';
    P.tear = Math.sin(t * 6 + s.q * 4) > 0.3 ? 1 : 0;
    P.by = 1; P.tk = 0.12; P.hx = 2; P.hy = 5 - P.tear; P.legs = [[0, 0], [0, 0], [-1, 2], [-1, 2]];   // el anca arriba, las manos flexionadas, el cuello hacia abajo
    P.eyes = blink(s, t, 2, 5) ? 'shut' : 'open';
  } else {                                                                // parado: olfatea, levanta la vista, mueve las orejas
    if (now(s, 'sniff', t, 3, 8, 1.2) >= 0) { P.hy = 1; P.hx = 1; }
    else if (now(s, 'look', t, 3, 8, 1.5) >= 0) P.hy = -1;
    P.ear = now(s, 'ear', t, 2, 6, 0.2) >= 0 ? 1 : 0;
  }
  if (a !== 'rest' && a !== 'eat' && blink(s, t, 2, 6)) P.eyes = 'shut';
  const key = `${a}|${P.by},${P.tk},${P.hx},${P.hy},${P.eyes},${P.mouth},${P.ear},${P.b},${P.tear},${P.tail}|${P.legs ?? ''}|${P.T}|${s.z > 0.3 ? 1 : 0}`;
  const img = bake(s, key, JW, JH, () => (a === 'rest' ? jaguarLying(P) : jaguarStanding(P)));
  return { img, ax: JOX + 15, ay: JOY + 17 };                           // como el dibujo de antes: el borde de abajo, en el piso
}
function jaguarStanding(P) {
  const ox = JOX, oy = JOY + P.by, gy = JOY + 15, L = P.legs ?? [[0, 0], [0, 0], [0, 0], [0, 0]];
  if (P.tk) tilt(P.tk, ox + 15);
  // las patas de atrás del lado lejano primero, después el cuerpo, la cola y las del lado cercano
  const air = P.a === 'leap' ? P.by - 2 : 0;
  const leg = i => { const J = J_LEGS[i], [dx, l] = L[i], hx = ox + J.x, hy = oy + 11.5; jLeg(J, hx, hy, hx + dx, gy + air - l, 3, -1); };
  leg(0); leg(2);
  jTail(ox + 6.5, oy + 6, J_TAIL[P.tail], P.T ?? []);
  stamp(J_BODY, ox + 6, oy + 4);
  const hx = ox + 22 + P.hx, hy = oy + P.hy;
  if (P.a === 'eat') { R(hx + 1, gy - 2, 8, 3, C.D); R(hx + 2, gy - 2, 6, 1, C.r); px(hx + 8, gy - 1, C.r); px(hx + 3, gy, C.B); }   // la presa en el suelo, entre las manos
  stamp(J_HEAD, hx, hy);
  if (P.ear) px(hx + 5, hy + 1, C.Y);                                    // mueve una oreja
  jEye(hx + 4, hy + 3, P.eyes);
  if (P.mouth) { R(hx + 5, hy + 8, 3, 1, C.r); px(hx + 7, hy + 8, C.w); }   // la boca abierta (rugiendo al saltar)
  leg(1); leg(3);
  tilt(0);
}
function jaguarLying(P) {
  const ox = JOX, oy = JOY + 7, eat = P.a === 'eat';
  jTail(ox + 5, oy + 7, J_TAIL[P.tail], P.T ?? [], 1.5);
  if (P.b) R(ox + 9, oy + 2, 11, 1, C.y);                                 // el lomo sube y baja al respirar
  stamp(J_RBODY, ox, oy);
  if (eat) { R(ox + 29, oy + 6, 7, 4, C.D); R(ox + 30, oy + 6, 5, 1, C.r); px(ox + 35, oy + 7, C.r); px(ox + 31, oy + 8, C.B); }   // la presa entre las manos
  const hx = ox + 22 + P.hx + (eat ? 4 : 0), hy = oy + P.hy + (eat ? 2 - P.tear : 0);
  stamp(J_RHEAD, hx, hy);
  if (P.ear) px(hx + 5, hy + 1, C.Y);
  jEye(hx + 3, hy + 3, P.eyes);
  if (P.mouth === 1) { R(hx + 4, hy + 5, 4, 1, C.r); px(hx + 4, hy + 4, C.w); px(hx + 7, hy + 6, C.w); }   // bostezo
  else if (P.mouth === 2) px(hx + 5, hy + 6, C.Q);                       // la lengua
  if (eat && P.tear) px(hx + 6, hy + 7, C.r);
}

// ---- cachorro de yaguareté ----
const CUB = JAGUAR2.cub, CUB_HEAD = sub(CUB, 10, 16, 0, 5), CUB_BODY = sub(CUB, 2, 13, 3, 7);
const CW = 24, CH = 16, COX = 3, COY = 4;
const CUB_LEGS = [{ x: 3, near: false }, { x: 7, near: true }, { x: 9, near: false }, { x: 13, near: true }];
const CUB_TROT = { duty: 0.5, offs: [0, 0.5, 0.5, 0], stride: 3, lift: 1.5 };
function cubDraw(c, s, t) {
  const moving = s.v > 0.04, P = { a: c.s === 'rest' ? 'rest' : c.s === 'eat' ? 'eat' : moving ? 'walk' : c.s === 'hide' ? 'hide' : 'stand', by: 0, hy: 0, hx: 0, closed: false, legs: null, tw: 0, play: '' };
  const a = P.a;
  if (a === 'walk') { stepOn(s, CUB_TROT.stride / CUB_TROT.duty, 4); P.legs = legsOf(CUB_TROT, s.ph); P.by = frac(s.ph * 2) < 0.5 ? 0 : -1; }
  else if (a === 'rest') { P.closed = now(s, 'peek', t, 3, 9, 1) < 0; P.by = 3; P.b = Math.sin(t * 1.6 + s.q * 5) > 0.3 ? 1 : 0; }
  else if (a === 'eat') { P.hy = 2 - (Math.sin(t * 8 + s.q) > 0.3 ? 1 : 0); P.hx = 1; }
  else if (a === 'hide') { P.by = 2; P.hy = 1; P.tw = Math.sin(t * 7 + s.q * 3) > 0.6 ? 1 : 0; P.legs = [[0, 2], [0, 2], [0, 2], [0, 2]]; }   // agachada y quieta, mirando a la madre cazar
  else {                                                                  // juega: se agazapa, menea la cola y salta
    const pl = now(s, 'play', t, 2, 6, 1.4);
    if (pl >= 0) { P.play = pl < 0.6 ? 'crouch' : pl < 0.85 ? 'jump' : 'land'; if (P.play === 'crouch') { P.by = 1; P.hy = 1; P.tw = Math.sin(t * 20) > 0 ? 1 : 0; } else if (P.play === 'jump') { P.by = -3; P.legs = [[-2, 1], [-2, 1], [2, 2], [2, 2]]; } }
    else if (now(s, 'paw', t, 3, 8, 0.6) >= 0) P.legs = [[0, 0], [0, 0], [0, 0], [2, Math.sin(t * 16) > 0 ? 3 : 2]];   // manotea algo
  }
  P.closed = P.closed || blink(s, t, 1.5, 4);
  const wag = a === 'walk' ? Math.sin(s.ph * PI * 2) * 0.3 : Math.sin(t * 3 + s.q * 6) * 0.35;
  const key = `${a}${P.play}|${P.by},${P.hy},${P.hx},${P.closed ? 1 : 0},${P.tw},${P.b ?? 0}|${P.legs ?? ''}|${q(wag, 5)}`;
  const img = bake(s, key, CW, CH, () => {
    const ox = COX, oy = COY + P.by, gy = COY + 10, L = P.legs ?? [[0, 0], [0, 0], [0, 0], [0, 0]];
    const leg = i => {
      if (a === 'rest') return;
      const J = CUB_LEGS[i], [dx, l] = L[i], x = ox + J.x + dx, top = oy + 8, bot = (P.play === 'jump' ? oy + 10 : gy) - l;
      if (bot - top >= 0) R(x, top, 1, bot - top + 1, J.near ? C.Y : C[1]);
      px(x, bot, J.near ? C.v : C.N);
    };
    leg(0); leg(2);
    const ta = a === 'rest' ? [3.0, 3.2, 3.6] : [-2.0, -1.8, -1.5];       // la colita parada (echado, apoyada atrás)
    chain(ox + 2, oy + 4.5, [[1.5, ta[0] + wag + P.tw * 0.4, 1, C.K], [1.5, ta[1] + wag * 1.4 + P.tw * 0.6, 1, C.Y], [1, ta[2] + wag * 1.8, 1, C.K]]);
    stamp(CUB_BODY, ox + 2, oy + 3);
    if (a === 'rest' && P.b) R(ox + 4, oy + 2, 5, 1, C.y);
    const hx = ox + 10 + P.hx, hy = oy + P.hy - (a === 'rest' ? 1 : 0);
    stamp(CUB_HEAD, hx, hy);
    if (P.closed) { px(hx + 3, hy + 2, C.K); px(hx + 4, hy + 2, C.K); }
    leg(1); leg(3);
  });
  return { img, ax: COX + 8, ay: COY + 11 };
}

// ---- oso hormiguero ----
const AW0 = ANTEATER2.w0;
const A_TAIL = sub(AW0, 0, 9, 0, 9), A_BODY = sub(AW0, 9, 24, 1, 9), A_HEAD = sub(AW0, 23, 35, 2, 6);
const AW = 44, AH = 20, AOX = 3, AOY = 4;
// Patas (columna izquierda de la pata de tres de ancho), de atrás para adelante: lejos y cerca.
const A_LEGS = [{ x: 10, cols: ['D', 'D', 'K'] }, { x: 13, cols: ['J', 'J', 'K'] }, { x: 20, cols: ['K', 'S', 'K'] }, { x: 25, cols: ['K', 's', 'K'], claw: true }];
const A_WALK = { duty: 0.7, offs: [0, 0.5, 0.25, 0.75], stride: 4, lift: 1 };
export function anteaterDraw(c, s, t) {
  if (c.s === 'sleep' || c.young) return anteaterSleep(c, s, t);
  const dig = c.s === 'dig', moving = !dig && s.v > 0.03, P = { a: dig ? 'dig' : moving ? 'walk' : 'stand', by: 0, nose: 0, hy: 0, tongue: 0, legs: null, sway: 0, closed: false };
  if (moving) {
    stepOn(s, A_WALK.stride / A_WALK.duty, 1.6);
    P.legs = legsOf(A_WALK, s.ph);
    P.by = Math.round(0.5 - 0.5 * Math.cos(s.ph * PI * 4));
    P.nose = q(0.12 + Math.sin(s.ph * PI * 2 + s.q * 3) * 0.1, 20);     // barre el suelo con el hocico, olfateando
    P.sway = Math.round(Math.sin(s.ph * PI * 2) * 1.2);
  } else if (dig) {                                                       // rasca el hormiguero y mete el hocico, la lengua entra y sale
    const scr = Math.sin(t * 9 + s.q * 4) > 0;
    P.legs = [[0, 0], [0, 0], [0, 0], scr ? [2, 3] : [1, 0]];
    P.nose = 0.32; P.hy = 1;
    P.tongue = Math.max(0, Math.round(Math.sin(t * 17 + s.q * 3) * 3));
    P.sway = Math.round(Math.sin(t * 1.3 + s.q * 5) * 1);
  } else {
    P.nose = now(s, 'sniff', t, 2, 6, 1.5) >= 0 ? q(0.15 + Math.sin(t * 5) * 0.08, 20) : 0;
    P.sway = Math.round(Math.sin(t * 0.9 + s.q * 5) * 1);
  }
  P.closed = blink(s, t, 2, 6);
  const key = `${P.a}|${P.by},${P.nose},${P.hy},${P.tongue},${P.sway},${P.closed ? 1 : 0}|${P.legs ?? ''}`;
  const img = bake(s, key, AW, AH, () => {
    const ox = AOX, oy = AOY + P.by, gy = AOY + 12, L = P.legs ?? [[0, 0], [0, 0], [0, 0], [0, 0]];
    const leg = i => {
      const A = A_LEGS[i], [dx, l] = L[i], x = ox + A.x + dx, top = oy + 10, bot = Math.max(top + 1, gy - l);   // levantada: la mano en el aire
      for (let y = top; y <= bot; y++) R(x, y, 3, 1, C[A.cols[y === bot ? 2 : y === top ? 0 : 1]]);
      if (A.claw) px(x + 2, bot, C.P);
    };
    leg(0); leg(2);
    warp(A_TAIL, ox, oy, i => Math.round(P.sway * (9 - i) / 9));         // la cola peluda se balancea (la punta, más)
    stamp(A_BODY, ox + 9, oy + 1);
    tilt(P.nose, ox + 26);                                                 // el hocico baja hasta el suelo
    stamp(A_HEAD, ox + 23, oy + 2 + P.hy);
    if (P.closed) px(ox + 28, oy + 4 + P.hy, C.s);
    if (P.tongue) line(ox + 36, oy + 5 + P.hy, ox + 35 + P.tongue, oy + 5 + P.hy, C[3]);   // la lengua larga
    tilt(0);
    leg(1); leg(3);
  });
  return { img, ax: AOX + 18, ay: AOY + 14 };
}
function anteaterSleep(c, s, t) {                                         // hecho un bollo, tapado con la cola, respirando
  const b = Math.sin(t * 1.2 + s.q * 5) > 0.25 ? 1 : 0, tw = now(s, 'tw', t, 6, 18, 0.3) >= 0 ? 1 : 0;
  const key = `z${b}${tw}`;
  const img = bake(s, key, 21, 13, () => {
    if (b) stamp(ANTEATER2.sleep.slice(0, 2), 2, 2);
    stamp(ANTEATER2.sleep, 2, 3);
    if (tw) px(1, 3 + 6, C.K);                                            // se le mueve el hocico, soñando
  });
  return { img, ax: 10, ay: 12 };
}
