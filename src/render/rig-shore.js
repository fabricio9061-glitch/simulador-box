// La rana, el cangrejo y la tortuga marina, armados por partes y movidos por lo que hacen (ver critter-rig.js):
// · la rana respira con la garganta (rapidito), parpadea hundiendo los ojos, infla el buche al croar; al saltar se
//   empuja con las patas de atrás, vuela estirada y cae con las manos adelante;
// · el cangrejo camina de costado moviendo las patas de a tres (unas apoyadas y otras en el aire), sube y baja los ojos
//   cada uno por su cuenta, escarba la arena llevándose la comida a la boca con una pinza y después con la otra, y
//   persiguiendo levanta las pinzas abiertas;
// · la tortuga se arrastra por la arena: la aleta de adelante se estira, se apoya y tira del cuerpo, que se levanta un
//   poco con cada brazada, y la cabeza va y viene; cavando el nido tira arena con las aletas de atrás; en el mar asoma
//   la cabeza para respirar y la aleta corta el agua; las tortuguitas corren al mar aleteando como locas.
import { FROG2, CRAB2, TURTLE2 } from './critter-art.js';
import { C, PI, clamp, frac, q, R, px, line, oval, stamp, tilt, bake, now, blink, foot, stepOn } from './rig-kit.js';

const sub = (rows, x0, x1, y0, y1) => rows.slice(y0, y1 + 1).map(r => r.slice(x0, x1 + 1));

// ---- rana ----
const FW = 20, FH = 14, FOX = 3, FOY = 4;                                 // como el dibujo de antes: 8 filas, con el borde en el piso
export function frogDraw(c, s, t) {
  const air = (c.s === 'hop' || c.s === 'dive') && s.z > 0.015, p = c.p ?? 0.5;
  const P = { a: air ? (p < 0.22 ? 'push' : p > 0.72 ? 'land' : 'fly') : 'sit', shut: false, th: 0, sac: 0 };
  if (!air) {
    P.th = Math.sin(t * 17 + s.q * 7) > 0.3 ? 1 : 0;                      // respira con la garganta
    if (c.sing) { const k = frac(t / 1.15 + s.q); P.sac = k < 0.6 ? (k < 0.1 ? 1 : k < 0.45 ? 3 : 2) : 0; P.th = 0; }   // croa: el buche se infla y se desinfla
    P.shut = blink(s, t, 2, 7);
  }
  const key = `${P.a}${P.shut ? 1 : 0}${P.th}${P.sac}`;
  const img = bake(s, key, FW, FH, () => {
    const ox = FOX, oy = FOY;
    if (P.a === 'fly') { stamp(FROG2.hop, ox, oy + 2); return; }          // estirada en el aire
    if (P.a === 'push') {                                                 // se empuja: la nariz para arriba y las patas que se estiran
      tilt(-0.18, ox + 8); stamp(FROG2.hop, ox, oy + 2); tilt(0);
      line(ox + 2, oy + 5, ox - 1, oy + 8, C.F); line(ox + 3, oy + 5, ox + 1, oy + 8, C.f);
      return;
    }
    if (P.a === 'land') {                                                 // cae: la nariz para abajo, las manos adelante
      tilt(0.12, ox + 6); stamp(FROG2.sit, ox, oy); tilt(0);
      px(ox + 11, oy + 7, C.F); px(ox + 12, oy + 7, C.F);
      return;
    }
    stamp(FROG2.sit, ox, oy, P.shut ? { k: 'f', y: 'f' } : null);
    if (P.th) px(ox + 12, oy + 5, C.n);                                   // la garganta que sube y baja
    if (P.sac) { const r = [0, 1.3, 2.4, 3][P.sac]; oval(ox + 12, oy + 5.5, r, r * 0.8, C.P); px(ox + 12, oy + 5, C.w); }   // el buche inflado
  });
  return { img, ax: FOX + 6, ay: FOY + 8 };
}

// ---- cangrejo (de frente) ----
const CR = CRAB2.a;
const CR_SHELL = sub(CR, 5, 13, 2, 6), CR_CLAW_L = sub(CR, 0, 3, 2, 4), CR_CLAW_R = sub(CR, 15, 18, 2, 4);
const KW = 23, KH = 15, KOX = 2, KOY = 2;
// Patas de cada lado: dónde salen del caparazón y dónde pisan (del lado izquierdo; el derecho es el espejo).
const CR_LEGS = [[5.5, 6.5, 2, 10], [6, 7, 3.5, 10.5], [7, 7, 5, 10.5]];
export function crabDraw(c, s, t) {
  const moving = s.v > 0.03, pick = c.s === 'pick' || c.s === 'eat', chase = c.s === 'chase';
  const P = { by: 0, legs: null, cl: [0, 0], cr: [0, 0], open: 0, eye: [0, 0] };
  if (moving) {                                                           // de costado: tres patas apoyadas y tres en el aire
    stepOn(s, 5, 6);
    const dir = s.vx >= 0 ? 1 : -1, u = frac(s.ph), a = u < 0.5, k = Math.sin((a ? u : u - 0.5) * 2 * PI);
    P.legs = [0, 1, 2].map(i => { const up = (i % 2 === 0) === a; return up ? [Math.round(dir * 1.5 * (1 - 2 * Math.abs(k - 0.5))), Math.round(Math.max(0, k) * 1.4)] : [0, 0]; });
    P.by = k > 0.7 ? -1 : 0;
  }
  if (pick) {                                                             // escarba y se lleva la comida a la boca, una pinza y la otra
    const u = frac(t / 0.9 + s.q * 3);
    if (u < 0.5) P.cl = [u < 0.25 ? 2 : 1, 3]; else P.cr = [u < 0.75 ? 2 : 1, 3];
  } else if (chase) { P.cl = [0, -2]; P.cr = [0, -2]; P.open = Math.sin(t * 14) > 0 ? 1 : 0; }   // las pinzas arriba, abriendo y cerrando
  else if (now(s, 'snap', t, 3, 8, 0.5) >= 0) P.open = Math.sin(t * 20) > 0 ? 1 : 0;
  P.eye = [now(s, 'eyeL', t, 2, 6, 0.6) >= 0 ? 1 : 0, now(s, 'eyeR', t, 2, 6, 0.6) >= 0 ? 1 : 0];   // cada ojo baja por su cuenta
  const key = `${P.by}|${P.legs ?? ''}|${P.cl},${P.cr},${P.open}|${P.eye}`;
  const img = bake(s, key, KW, KH, () => {
    const ox = KOX, oy = KOY + P.by, L = P.legs ?? [[0, 0], [0, 0], [0, 0]];
    for (const side of [-1, 1]) CR_LEGS.forEach(([rx, ry, fx, fy], i) => {
      const mx = side < 0 ? rx : 18 - rx, mf = side < 0 ? fx : 18 - fx, [dx, l] = L[side < 0 ? i : i === 1 ? 0 : 1];   // de a tres: 1 y 3 de un lado con la 2 del otro
      const kx = (mx + mf) / 2 + (side < 0 ? -1 : 1), ky = ry + 1.5;
      line(ox + mx, oy + ry, ox + kx, oy + ky, C.r); line(ox + kx, oy + ky, ox + mf + dx, KOY + fy - l, C[2]);
    });
    for (const [i, e] of [[7, P.eye[0]], [11, P.eye[1]]]) { if (!e) px(ox + i, oy + 1, C[2]); px(ox + i, oy + e, C.k); }   // los ojos en sus palitos
    stamp(CR_SHELL, ox + 5, oy + 2);
    const claw = (rows, x, d, [dx, dy]) => {
      stamp(rows, ox + x + dx * d, oy + 2 + dy, P.open ? { 3: '.' } : null);
      line(ox + (d < 0 ? 4 : 14), oy + 4.5, ox + x + dx * d + (d < 0 ? 3 : 0), oy + 4 + dy, C[2]);   // el brazo
    };
    claw(CR_CLAW_L, 0, 1, P.cl); claw(CR_CLAW_R, 15, -1, P.cr);
  });
  return { img, ax: KOX + 9, ay: KOY + 12 };
}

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
