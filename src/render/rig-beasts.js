// El oso hormiguero, armado por partes a partir de su dibujo (cabeza, cuerpo, cola) con las patas y la cola hechas a mano
// en cada cuadro, según lo que hace (ver critter-rig.js). El jaguar ya tiene cuerpo físico (body.js, bodies.js).
// · camina despacio sobre los nudillos, balanceando la cola peluda y barriendo el suelo con el hocico;
//   en el hormiguero rasca con la garra y mete el hocico sacando la lengua sin parar; duerme hecho un bollo tapado con la cola.
import { ANTEATER2 } from './critter-art.js';
import { C, PI, clamp, frac, q, R, px, line, limb, chain, stamp, warp, tilt, bake, now, blink, spring, foot, stepOn } from './rig-kit.js?v=305';

const sub = (rows, x0, x1, y0, y1) => rows.slice(y0, y1 + 1).map(r => r.slice(x0, x1 + 1));
const blank = (rows, x0, x1, y0, y1) => rows.map((r, j) => (j < y0 || j > y1 ? r : r.slice(0, x0) + '.'.repeat(x1 - x0 + 1) + r.slice(x1 + 1)));
const legsOf = (G, ph) => G.offs.map(o => foot(ph, o, G.duty, G.stride, G.lift).map(v => Math.round(v)));
const tq = T => T.map(v => q(v, 6));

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
