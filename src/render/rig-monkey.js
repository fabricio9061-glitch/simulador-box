// El mono, con el cuerpo armado por partes y movido por lo que hace (ver critter-rig.js):
// · sentado en una rama mira alrededor (a veces para atrás), se rasca, se espulga, parpadea y la cola le cuelga y se
//   balancea; comiendo, se lleva la fruta a la boca con una mano y mastica;
// · en el suelo camina en cuatro patas (cada mano y cada pie pisan según lo que avanza) con la cola parada en signo de
//   pregunta, y al huir sale a los saltos; junta comida del suelo y se la come sentado;
// · trepa abrazado al tronco: una mano arriba y el pie del otro lado, según lo que sube (y al revés si baja);
// · en el aire, de rama en rama, se estira con los brazos adelante y la cola atrás;
// · duerme hecho un bollo con la cabeza en las rodillas, respirando despacio; toma agua agachado en la orilla, a lengüetazos.
import { C, PI, clamp, frac, q, R, px, blob, line, limb, chain, stamp, tilt, bake, now, blink, spring, foot, stepOn } from './rig-kit.js';

const W = 32, H = 36, AX = 16, AY = 26;                                   // AY: la rama (o el suelo) donde se apoya
const HEAD = ['..ddddd..', '.ddddddd.', '.mmddddd.', 'Emmekeke.', 'QmmeeeeEe', '.mmeeQeeE', '.mmEEEEm.'];
const SHUT = { k: 'E' };
const WALK = { duty: 0.65, offs: [0, 0.5, 0.25, 0.75], stride: 5, lift: 1.5 };
const BOUND = { duty: 0.42, offs: [0, 0.1, 0.5, 0.6], stride: 8, lift: 3 };

function head(x, y, P) {
  stamp(HEAD, x, y, P.closed ? SHUT : null, P.back);
  if (P.chew) px(P.back ? x + 3 : x + 5, y + 5, C.d);                    // la boca abierta, masticando
}
function tail(x, y, shape, T, lens) {
  chain(x, y, shape.map((a, i) => [lens[i], a + (T[i] ?? 0), 1, C.M]));
}

// ---- la pose ----
export function monkeyPose(c, s, t) {
  const ground = s.z < 0.25, moving = s.v > 0.05, P = { a: 'sit', closed: false, back: false, chew: false, hx: 0, hy: 0, b: 0, hand: 0, fruit: false, legs: null, by: 0, tree: !ground };
  if (c.climb) P.a = 'climb';
  else if (c.s === 'sleep') P.a = 'sleep';
  else if (moving && ground) P.a = c.s === 'flee' || s.v > 0.9 ? 'run' : 'walk';
  else if (moving) P.a = 'leap';
  else if (c.dk?.ph === 'sip') P.a = 'drink';
  else if (c.s === 'eat') P.a = 'eat';
  else if (c.s === 'forage') P.a = 'forage';
  const a = P.a;
  P.closed = a === 'sleep' || blink(s, t, 1.5, 5);
  // cola: se balancea sola y se queda atrás cuando arranca o frena
  const idle = Math.sin(t * (0.7 + s.q * 0.5) + s.q * 9) * (a === 'sleep' ? 0.08 : 0.22);
  const T = spring(s, a === 'walk' || a === 'run' ? Math.sin(s.ph * PI * 2) * 0.25 : idle, -s.ax * 0.04 * (c.face ?? 1));
  P.T = T.map(v => q(v, 7));
  if (a === 'walk' || a === 'run') {
    const G = a === 'run' ? BOUND : WALK;
    stepOn(s, G.stride / G.duty);
    P.legs = G.offs.map(o => foot(s.ph, o, G.duty, G.stride, G.lift).map(v => Math.round(v)));
    P.by = a === 'run' ? -Math.round(Math.max(0, Math.sin(s.ph * PI * 2)) * 2) : -Math.round(0.5 - 0.5 * Math.cos(s.ph * PI * 4));
    P.hy = a === 'run' ? 1 : 0;
    if (a === 'walk' && now(s, 'look', t, 2, 6, 0.8) >= 0) P.hy = -1;
  } else if (a === 'climb') {
    s.cp = (s.cp ?? 0) + clamp(s.vz * s.dt * 32 / 9, -s.dt * 4, s.dt * 4);   // lo que subió (o bajó): cada 9 píxeles, una brazada
    P.cp = Math.round(frac(s.cp) * 8) / 8;
    P.by = Math.round(Math.sin(s.cp * PI * 2) * 0.6);
  } else if (a === 'leap') {
    P.up = s.vz > 0.06 ? 1 : s.vz < -0.06 ? -1 : 0;
  } else if (a === 'sleep') {
    P.b = Math.sin(t * 1.3 + s.q * 5) > 0.3 ? 1 : 0;                      // respira despacio
  } else if (a === 'drink') {
    P.hy = Math.sin(t * 9 + s.q * 3) > 0.5 ? -1 : 0;                       // a lengüetazos
  } else {                                                               // sentado: en la rama o en el suelo
    if (a === 'eat' || a === 'forage') {
      const pick = a === 'forage' && now(s, 'pick', t, 2.5, 5, 1.6) >= 0;  // junta algo del suelo
      if (pick) { P.a = 'pick'; P.hy = 1; P.hx = 1; }
      else {                                                             // a la boca y mastica
        const u = frac(t / (1.4 + s.q * 0.8) + s.q * 7);
        P.hand = u < 0.3 ? 2 : 0; P.chew = u >= 0.3 && Math.sin(t * 14) > 0; P.fruit = P.hand !== 2 && u < 0.85;
      }
    } else {
      if (now(s, 'back', t, 3, 9, 1.4) >= 0) P.back = true;             // mira para atrás
      else if (now(s, 'scr', t, 7, 16, 1.3) >= 0) P.hand = Math.sin(t * 22) > 0 ? 3 : 4;   // se rasca la cabeza
      else if (now(s, 'groom', t, 9, 20, 2.5) >= 0) { P.hand = 5; P.hy = 2; P.hx = 1; }   // se espulga
      else if (now(s, 'up', t, 2, 6, 1) >= 0) P.hy = -1;                 // levanta la vista
    }
    P.b = Math.sin(t * 2 + s.q * 4) > 0.85 ? 1 : 0;
  }
  return P;
}

export function monkeyDraw(c, s, t) {
  const P = monkeyPose(c, s, t);
  const key = `${P.a}${P.closed ? 1 : 0}${P.back ? 1 : 0}${P.chew ? 1 : 0}|${P.hx},${P.hy},${P.b},${P.by},${P.hand}${P.fruit ? 1 : 0}|${P.legs ?? ''}|${P.cp ?? ''}${P.up ?? ''}|${P.T}|${P.tree ? 1 : 0}`;
  const img = bake(s, key, W, H, () => paint(P));
  return { img, ax: P.a === 'climb' ? 21 : AX, ay: AY };
}

// ---- el dibujo ----
function paint(P) {
  const a = P.a, T = P.T;
  if (a === 'walk' || a === 'run') {
    const by = P.by, L = P.legs;
    tail(7, 16 + by, [-2.4, -1.8, -1.1, -0.3, 0.4], T, [3, 3, 2, 2, 1]);
    const leg = (i, x, col, foot, bend) => { const [dx, lf] = L[i]; limb(x, 20 + by, x + dx, 25 - lf, 6.2, bend, col, 2); R(x + dx - 1, 25 - lf, 2, 1, foot); };
    leg(0, 11, C.M, C.d, 1); leg(2, 19, C.M, C.E, -1);                     // patas de atrás (las del otro lado)
    blob(7, 15 + by, 14, 7, C.m); R(8, 15 + by, 12, 1, C.M); R(10, 20 + by, 8, 1, C.e); R(7, 17 + by, 1, 3, C.M);
    leg(1, 9, C.m, C.d, 1); leg(3, 17, C.m, C.E, -1);
    head(18, 9 + by + P.hy, P);
    return;
  }
  if (a === 'leap') {
    tilt(P.up > 0 ? -0.3 : P.up < 0 ? 0.3 : 0, 14);
    tail(8, 17, [PI - 0.1, PI - 0.35, PI - 0.8, PI - 1.4], T, [4, 3, 3, 2]);
    line(10, 19, 4, 21, C.M, 2); R(3, 21, 2, 1, C.d);                       // patas estiradas atrás
    blob(8, 15, 13, 6, C.m); R(9, 15, 11, 1, C.M); R(11, 20, 7, 1, C.e);
    line(11, 19, 5, 22, C.m, 2); R(4, 22, 2, 1, C.d);
    line(17, 16, 24, 14, C.M, 1); px(25, 14, C.E);                          // brazos adelante, para agarrarse
    line(18, 17, 25, 16, C.m, 2); R(25, 16, 2, 1, C.E);
    head(19, 9, P);
    tilt(0);
    return;
  }
  if (a === 'climb') {                                                   // abrazado al tronco (a la derecha)
    const by = P.by, cp = P.cp, grip = (o, top, span) => {               // mano o pie: quieto contra el tronco mientras el cuerpo sube, y después se estira
      const u = frac(cp + o);
      if (u < 0.6) return top + span * (u / 0.6);
      const k = (u - 0.6) / 0.4; return top + span - span * k * k * (3 - 2 * k);
    };
    tail(13, 21 + by, [PI / 2 + 0.35, PI / 2 + 0.1, PI / 2 - 0.2, PI / 2 - 0.9, -0.4], T, [3, 3, 3, 2, 1]);
    limb(15, 13 + by, 20, grip(0.5, 6, 6), 6, -1, C.M, 1); px(20, Math.round(grip(0.5, 6, 6)), C.E);
    limb(15, 20 + by, 20, grip(0, 17, 6), 6, 1, C.M, 2); px(20, Math.round(grip(0, 17, 6)), C.d);
    blob(12, 11 + by, 6, 10, C.m); R(12, 12 + by, 1, 8, C.M); R(16, 13 + by, 2, 6, C.e);
    head(12, 4 + by, P);
    limb(16, 13 + by, 20, grip(0, 6, 6), 6, -1, C.m, 2); R(20, Math.round(grip(0, 6, 6)), 1, 2, C.E);
    limb(16, 20 + by, 20, grip(0.5, 17, 6), 6, 1, C.m, 2); R(20, Math.round(grip(0.5, 17, 6)), 1, 2, C.d);
    return;
  }
  if (a === 'drink') {                                                   // agachado en la orilla, la boca en el agua
    tail(7, 16, [-2.7, -2.1, -1.3, -0.5], T, [3, 3, 2, 2]);
    tilt(0.22, 10);
    limb(11, 20, 10, 25, 6.2, 1, C.M, 2); limb(19, 20, 21, 25, 6.2, -1, C.M, 2);
    blob(7, 15, 14, 7, C.m); R(8, 15, 12, 1, C.M); R(10, 20, 8, 1, C.e);
    limb(9, 20, 8, 25, 6.2, 1, C.m, 2); limb(17, 20, 19, 25, 6.2, -1, C.m, 2); R(18, 25, 2, 1, C.E);
    head(19, 13 + P.hy, P);
    tilt(0);
    return;
  }
  if (a === 'sleep') {                                                   // hecho un bollo, la cabeza en las rodillas
    if (P.tree) tail(10, 24, [PI / 2 + 0.3, PI / 2 + 0.1, PI / 2 - 0.2, PI / 2 - 0.9, -0.2], T, [3, 3, 3, 2, 1]);
    else tail(9, 25, [PI, PI + 0.05, PI + 0.4, PI + 1.2, PI + 2], T, [3, 3, 2, 2, 1]);
    blob(9, 18, 9, 8, C.m); R(9, 19, 1, 6, C.M); R(10, 18, 6, 1, C.M);
    R(14, 24, 4, 2, C.m); R(17, 25, 2, 1, C.E);
    head(10, 13 + P.b, P);
    R(12, 21, 6, 2, C.M); R(17, 21, 1, 2, C.E);                            // los brazos cruzados
    return;
  }
  // sentado (en la rama o en el suelo): come, se rasca, se espulga, mira alrededor; o junta algo del suelo
  const b = P.b, pick = a === 'pick', hand = P.hand;
  if (P.tree) tail(9, 23, [PI / 2 + 0.5, PI / 2 + 0.3, PI / 2 + 0.05, PI / 2 - 0.5, -0.3], T, [3, 3, 3, 2, 2]);
  else tail(9, 25, [PI, PI + 0.05, PI + 0.4, PI + 1.2, PI + 2], T, [3, 3, 2, 2, 1]);
  if (pick) tilt(0.18, 9);
  const near = pick ? [19, 24] : hand === 2 ? [15, 16 + b] : hand === 3 || hand === 4 ? [11, 10 + (hand === 4 ? 1 : 0) + b] : hand === 5 ? [16, 22] : P.fruit ? [16, 20 + b] : [16, 22];
  if (pick) { line(12, 19 + b, 18, 24, C.d, 1); px(18, 25, C.E); }         // el otro brazo también al suelo
  blob(9, 17 + b, 8, 7 - b, C.m); R(9, 18 + b, 1, 5 - b, C.M); R(13, 18 + b, 2, 4, C.e); R(11, 17 + b, 4, 1, C.T);
  R(9, 23, 8, 1, C.M); R(10, 24, 7, 1, C.m); R(9, 24, 1, 1, C.M);           // los muslos
  R(11, 25, 4, 1, C.d); R(15, 25, 2, 1, C.E);                             // los pies
  head(9 + P.hx, 10 + b + P.hy, P);
  const up = hand === 3 || hand === 4;
  limb(14, 18 + b, near[0], near[1], up ? 9 : 6, up ? 1 : -1, C.M, 1);    // el brazo de adelante
  R(near[0], near[1], 2, 2, C.E);
  if (P.fruit || hand === 2) { const [fx, fy] = hand === 2 ? [16, 14 + b] : [17, 18 + b]; R(fx, fy, 2, 2, C.r); px(fx, fy, C['3']); px(fx + 1, fy - 1, C.g); }   // la fruta en la mano
  tilt(0);
}
