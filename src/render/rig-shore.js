// Las tortuguitas (la rana, el cangrejo y la tortuga grande tienen cuerpo físico: shore-bodies.js), armados por partes y movidos por lo que hacen (ver critter-rig.js):
// · el cangrejo camina de costado moviendo las patas de a tres (unas apoyadas y otras en el aire), sube y baja los ojos
//   cada uno por su cuenta, escarba la arena llevándose la comida a la boca con una pinza y después con la otra, y
//   persiguiendo levanta las pinzas abiertas;
// · la tortuga se arrastra por la arena: la aleta de adelante se estira, se apoya y tira del cuerpo, que se levanta un
//   poco con cada brazada, y la cabeza va y viene; cavando el nido tira arena con las aletas de atrás; en el mar asoma
//   la cabeza para respirar y la aleta corta el agua; las tortuguitas corren al mar aleteando como locas.
import { CRAB2, TURTLE2 } from './critter-art.js';
import { C, PI, clamp, frac, q, R, px, line, oval, stamp, tilt, bake, now, blink, foot, stepOn } from './rig-kit.js?v=259';

const sub = (rows, x0, x1, y0, y1) => rows.slice(y0, y1 + 1).map(r => r.slice(x0, x1 + 1));

// ---- tortuga marina ----
const TA = TURTLE2.a;
const T_SHELL = sub(TA, 4, 21, 0, 6), T_HEAD = sub(TA, 22, 27, 2, 5);
const TW = 40, TH = 16, TOX = 5, TOY = 2;
// La aleta de adelante, del hombro a la punta (ancha en la base, fina en la punta).
function flipper(sx, sy, tx, ty) {
  const mx = sx + (tx - sx) * 0.45, my = sy + (ty - sy) * 0.45;
  line(sx, sy, mx, my, C[7], 3); line(mx, my, tx, ty, C[7], 2); line(sx + (tx - sx) * 0.7, sy + (ty - sy) * 0.7 + 1, tx, ty + 1, C[8]);
}
export function turtleDraw(c, s, t, o) {
  if (c.young) return hatchlingDraw(c, s, t);
  const wet = !!o?.wet, P = { a: wet ? 'swim' : c.s === 'dig' ? 'dig' : s.v > 0.02 ? 'crawl' : 'rest', fx: 0, fy: 0, by: 0, hx: 0, hy: 0, rf: 0, shut: false };
  if (P.a === 'crawl') {                                                  // brazada: se estira, apoya y tira; el cuerpo se levanta al tirar
    stepOn(s, 7, 1.2);
    const u = frac(s.ph);
    if (u < 0.8) { const k = u / 0.8; P.fx = Math.round(24 - k * 18); P.fy = 10; P.by = k > 0.2 && k < 0.8 ? -1 : 0; P.hx = k > 0.5 ? 1 : 0; }   // tira, apoyada en la arena
    else { const k = (u - 0.8) / 0.2; P.fx = Math.round(6 + k * 18); P.fy = 9; }   // y la vuelve a estirar, rápido
    P.rf = u < 0.5 ? 1 : 0;
  } else if (P.a === 'dig') {                                             // cava con las aletas de atrás y tira arena
    P.fx = 8; P.fy = 10; P.rf = Math.sin(t * 7 + s.q * 4) > 0 ? 2 : -1;
    if (now(s, 'breath', t, 2, 5, 0.8) >= 0) P.hy = -1;
  } else if (P.a === 'swim') {                                            // nada: la aleta sube y baja; de a ratos asoma la cabeza
    const u = Math.sin(t * 2.2 + s.q * 6);
    P.fx = Math.round(14 + u * 6); P.fy = Math.round(8 - u * 3);
    P.by = Math.round(Math.sin(t * 1.3 + s.q * 4) * 0.6);
    P.hy = now(s, 'breath', t, 3, 9, 1.5) >= 0 ? -1 : 0;
  } else { P.fx = 8; P.fy = 10; if (now(s, 'look', t, 2, 6, 1.2) >= 0) P.hx = 1; }
  P.shut = blink(s, t, 2.5, 7);
  const key = `${P.a}|${P.fx},${P.fy},${P.by},${P.hx},${P.hy},${P.rf},${P.shut ? 1 : 0}`;
  const img = bake(s, key, TW, TH, () => {
    const ox = TOX, oy = TOY + P.by;
    // la aleta de atrás (empuja o tira arena)
    line(ox + 6, oy + 7, ox + 1, oy + 8 - P.rf, C[7], 2); px(ox, oy + 8 - P.rf, C[8]);
    if (P.rf === 2) { px(ox - 2, oy + 4, C.n); px(ox - 3, oy + 6, C.n); }   // la arena que vuela
    stamp(T_SHELL, ox + 4, oy);
    stamp(T_HEAD, ox + 22 + P.hx, oy + 2 + P.hy, P.shut ? { k: '7' } : null);
    if (P.hx) px(ox + 22, oy + 4 + P.hy, C[7]);                          // el cuello estirado
    flipper(ox + 19, oy + 6, ox + P.fx, TOY + P.fy);
  });
  return wet ? { img, ax: TOX + 14, ay: TOY + 9, water: true } : { img, ax: TOX + 14, ay: TOY + 12 };
}
function hatchlingDraw(c, s, t) {                                         // aletea rapidísimo, una aleta y la otra
  const moving = s.v > 0.02, f = moving ? Math.floor(t * 9 + s.q * 4) % 2 : 0;
  const key = `h${f}`;
  const img = bake(s, key, 14, 9, () => {
    stamp(TURTLE2.baby.slice(0, 4), 2, 2);
    if (f) { line(4, 5, 2, 4, C[8]); line(9, 5, 11, 4, C[8]); }            // las aletas arriba
    else { line(4, 5, 2, 6, C[8]); line(9, 5, 11, 6, C[8]); }             // abajo
  });
  return { img, ax: 6, ay: 8 };
}
