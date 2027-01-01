// Garza, armada por partes (cuerpo gris, cuello blanco largo, gorro y cresta negros, pico amarillo, patas largas) y
// movida por lo que hace: parada en la orilla con el cuello en S, mira alrededor y parpadea; al ver una presa se queda dura
// y estira el cuello de golpe; camina despacio levantando bien las patas; traga con la cabeza para arriba; vuela con
// aletazos lentos, el cuello recogido y las patas estiradas para atrás; duerme encogida arriba del árbol.
import { R, px, line, bake, now, blink, flap, stepOn, foot } from './rig-kit.js?v=879';
import { flesh, voval, limb } from './flesh.js?v=879';
import { wingFold, wingOpen } from './feathers.js?v=879';
import { birdWeather } from './avian.js?v=879';

const GL = '#b9c1cb', W = '#f2f1ea', K = '#2a2c36', Y = '#e8b640', YD = '#b9862a', L = '#8a7a58', LD = '#5e5444';
const BODY = { base: '#a3adb9', back: '#8b96a4', belly: '#dfe2e4', bellyAt: 0.45 }, NECK = { base: W, back: '#d9dad6', belly: '#ffffff', backAt: -0.55 };
const WING = { cov: '#a9b3bf', wing: '#8b96a4', tip: '#4a5260' }, OPEN = { cov: '#a9b3bf', wing: '#8b96a4', fly: '#5b6472', tip: '#363c48' };

function body(x, y, young, f = 0, d = 0) {                               // f: esponjada de frío; d: las alas caídas de calor
  flesh([[x + 1, y + 4, 1.4 + f * 0.6], [x + 4, y + 3, 2.9 + f], [x + 8, y + 2.4, 2.6 + f]], BODY, { fur: { n: 0.25, e: 0, s: 2 } });
  if (!young) { voval(x + 9, y + 3.6, 1.5, 1.6, '#3a3e4a'); px(x + 9, y + 1, '#a8704e'); px(x + 10, y + 2, '#a8704e'); }   // el costado negro y el hombro rojizo
  wingFold(x + 8, y + 2, x - 2, y + 4.6 + d, 2.5 + f * 0.6, WING);
  if (!young) { line(x + 2, y + 5, x - 1, y + 7, GL); px(x + 4, y + 6, GL); px(x + 10, y + 5, W); px(x + 10, y + 6, W); }   // las plumas largas que cuelgan
}
// d: para qué lado mira el pico (1 adelante, -1 atrás); a: cuánto baja el pico
function head(x, y, shut, young, crest, d = 1, a = 0, gap = 0) {
  const cx = x + 2, X = v => Math.round(cx + d * v - (d < 0 ? 1 : 0));
  if (crest && !young) { px(X(-3), y + 1, K); px(X(-4), y + 2, K); px(X(-5), y + 2, K); }   // la cresta
  line(X(2), y + 1.4, X(6), y + 1.4 + a, Y); line(X(2), y + 2.4 + (gap ? 0.6 : 0), X(gap ? 5 : 4), y + 2.4 + a * 0.6 + gap, YD); if (gap) px(X(3), y + 2, '#b0504a');   // el pico largo, más oscuro abajo
  voval(cx, y + 1.6, 2.3, 1.8, { base: W, back: young ? '#8b96a4' : W, belly: '#ffffff' });
  if (!young) { R(Math.min(X(-2), X(1)), y, 4, 1, K); px(X(-2), y + 1, K); }          // la gorra negra
  px(X(1), y + 1, shut ? '#c9c8c0' : '#2a2018'); if (!shut) px(X(2), y + 1, '#f0d060');
}
function legs(x, y, a, b, len, one) {                                         // finas, con la rodilla marcada
  for (const [q, o, c] of one ? [[2, 0, L]] : [[4, b, LD], [0, a, L]]) {
    const kx = x + q + o * 0.5 - 0.7, ky = y + len * 0.48;
    line(x + q, y, kx, ky, c); line(kx, ky, x + q + o, y + len, c); px(Math.round(kx), Math.round(ky), c === L ? '#a8966c' : L); R(Math.round(x + q + o), Math.round(y + len), 2, 1, c);
  }
}
// el cuello: una cadena que se afina, blanca, con la línea de pintas oscuras adelante
function neck(P, dots = true) {
  flesh(P.map(([x, y], k) => [x, y, 1.55 - k / (P.length - 1) * 0.35]), NECK, { bias: 0.12, seam: true });
  if (dots) for (let k = 0; k < P.length - 1; k++) px(Math.round((P[k][0] + P[k + 1][0]) / 2 + 0.6), Math.round((P[k][1] + P[k + 1][1]) / 2), '#6a7280');
}

export function heronDraw(c, s, t) {
  const young = !!c.young, fly = c.s === 'fly' || c.s === 'home' || (s.z > 0.3 && c.s !== 'roost' && c.s !== 'nest');
  const closed = blink(s, t, 2, 7);
  if (fly) {
    const w = flap(s, 1.6, 6), up = Math.round(w * 4);
    const key = `f${up}${young ? 1 : 0}${c.twig ? 't' : ''}`;
    const img = bake(s, key, 34, 28, () => {
      const by = 14, a = -w * 1.05, wx = 15 - Math.abs(w), wy = by - 1 + Math.sin(a) * 5, tx = wx - 3.4, ty = wy + Math.sin(a * 1.25) * 6.4;
      wingOpen([19, by], [wx + 2, wy], [tx + 2, ty], [-5.2, 1.2], OPEN, { n: 6, slot: 0.6 }, -1);   // el ala de atrás
      line(9, by + 2, 1, by + 3, LD); line(9, by + 3, 2, by + 4, L); R(0, by + 3, 2, 1, L);   // las patas estiradas para atrás
      flesh([[8, by + 1.4, 1], [13, by + 1, 2.4], [18, by + 0.6, 2.3], [21, by, 1.6]], BODY, { fur: { n: 0.25, e: 0, s: 2 } });
      flesh([[21, by + 0.6, 1.6], [23, by + 1.2, 1.5], [24, by - 0.6, 1.4]], NECK, {});   // el cuello recogido
      head(23, by - 3, false, young, true, 1, 0); if (c.twig) { line(27, by - 3, 31, by + 3, '#80603f'); px(30, by - 1, '#b89866'); px(29, by + 2, '#644832'); }   // la ramita para el nido
      wingOpen([18, by - 0.5], [wx, wy], [tx, ty], [-5.6, 1.4], OPEN, { n: 6, slot: 0.7 });
    });
    return { img, ax: 16, ay: 18 };
  }
  const air = birdWeather(c, s, t), f = air.puff * 0.3, gap = air.pant > 0.6 ? 2 : air.pant ? 1 : 0;   // esponjada de frío, o jadeando (avian.js)
  if (c.wooing && c.s === 'roost') {                                            // llama a una hembra: estira el cuello para arriba, lo baja y lo sacude
    const u = (t * 0.28 + s.q) % 1, h = u < 0.3 ? Math.round(u / 0.3 * 5) : u < 0.55 ? 5 : u < 0.8 ? Math.round((0.8 - u) / 0.25 * 5) : 0, open = h === 5;
    const img = bake(s, `s${h}${closed ? 1 : 0}`, 22, 26, () => {
      legs(8, 20, 0, 0, 5); body(4, 14, false);
      neck([[12.6, 16], [14.4, 13.4 - h * 0.4], [13.8, 11 - h], [14.2, 8.6 - h]], !open); head(13, 5 - h, closed, false, true, 1, open ? -3 : 0, open ? 1 : 0);
    });
    return { img, ax: 9, ay: 24 };
  }
  if (c.s === 'roost' || c.s === 'nest') {                                     // encogida arriba del árbol
    const key = `r${closed ? 1 : 0}${young ? 1 : 0}${c.s === 'nest' ? 1 : 0}${air.puff}${air.hot}${gap}`;
    const img = bake(s, key, 20, 16, () => {
      body(4, 6, young, f, air.hot * 0.4); neck([[13, 8], [14.4, 6.4], [13.6, 4.6]], false); head(12, 2 + (air.puff > 1 ? 1 : 0), closed, young, true, 1, 0, gap);
      if (c.s !== 'nest') { R(air.puff ? 8 : 7, 12, 1, 2, L); if (!air.puff) R(10, 12, 1, 2, LD); }
    });
    return { img, ax: 9, ay: 14 };
  }
  const stir = c.s === 'stir', bait = c.s === 'bait', strike = c.s === 'strike', eat = c.s === 'eat', walk = c.s === 'walk' && s.v > 0.002;
  let la = 0, lb = 0, lift = 0;
  if (stir) { la = Math.round(Math.sin(t * 13 + s.q * 5) * 2) + 2; lift = Math.sin(t * 13) > 0.3 ? 1 : 0; }   // la pata que tiembla en el barro
  if (walk) {
    // pasos largos y lentos; si el juego va rápido, no más de 3 por segundo: apoya menos tiempo en vez de patinar (como body.js)
    s.spd = (s.spd ?? 0) + (s.step / Math.max(s.dt, 0.001) - (s.spd ?? 0)) * Math.min(1, s.dt * 12);
    const cyc = Math.max(6, s.spd / 3), duty = Math.min(0.6, 4 / cyc);
    stepOn(s, cyc, 6);
    const f1 = foot(s.ph, 0, duty, 4, 2), f2 = foot(s.ph, 0.5, duty, 4, 2); la = Math.round(f1[0]); lb = Math.round(f2[0]); lift = Math.round(Math.max(f1[1], f2[1]));
  }
  const watch = stir || bait, tidy = c.want === 'Groom' && c.s === 'wade';   // acicalándose
  const look = !strike && !eat && !watch && now(s, 'look', t, 3, 9, 1.2) >= 0, preen = !strike && !eat && !walk && !watch && (tidy ? Math.sin(t * 0.9 + s.q * 6) > -0.4 : now(s, 'preen', t, 10, 24, 1.6) >= 0);
  const idle = !strike && !eat && !walk && !watch, cosy = idle && !preen && !s.att && air.puff, G = idle || walk ? gap : 0;
  const gulp = eat && Math.sin(t * 7 + s.q * 5) > 0.2 ? 1 : 0;
  const key = `w${watch ? 1 : 0}${strike ? 1 : 0}${eat ? 1 : 0}${gulp}${look && !cosy ? 1 : 0}${preen ? 1 : 0}${closed ? 1 : 0}${la},${lb},${lift}${young ? 1 : 0}${cosy ? 'c' : ''}${air.puff}${air.hot}${G}`;
  const img = bake(s, key, 28, 28, () => {
    const bx = 5, by = 11;
    legs(bx + 4, by + 6, la, lb, 10 - lift, cosy);
    body(bx, by, young, f, air.hot * 0.4);
    const A = [bx + 8.6, by + 2.2];
    if (strike) { neck([A, [bx + 12, by + 3], [bx + 15.5, by + 6]]); head(bx + 14, by + 5, false, young, true, 1, 2); return; }   // el cuello estirado de golpe hacia adelante y abajo
    if (watch) { neck([A, [bx + 11.6, by], [bx + 12.8, by - 3]]); head(bx + 12, by - 6, closed, young, true, 1, 3); return; }   // inclinada, mirando el agua
    if (preen) { neck([A, [bx + 10.4, by - 1.6], [bx + 9, by - 3.4]], false); head(bx + 5, by - 4, closed, young, false, -1, 3); return; }   // se acicala el lomo
    if (cosy) { neck([A, [bx + 11, by - 0.4], [bx + 9.6, by - 2.2], [bx + 10.4, by - 3.4]], false); head(bx + 9, by - 7, closed || air.puff > 1 && Math.sin(t * 0.7 + s.q * 6) > -0.2, young, true); return; }   // con frío: en una pata, el cuello metido entre los hombros
    // cuello en S: sube, se curva hacia atrás y la cabeza va adelante
    const hy = eat ? by - 11 : by - 10;
    neck([A, [bx + 11.6, by - 0.6], [bx + 10.6, by - 4], [bx + 11.8, hy + 2.6]]);
    if (gulp) voval(bx + 11, by - 4, 2, 1.6, W, { bias: 0.2 });                 // traga: se le ve bajar por el cuello
    if (look) head(bx + 9, hy, closed, young, true, -1); else head(bx + 11, hy, closed, young, true, 1, eat ? -2 : 0, G);
  });
  return { img, ax: 11, ay: 27, feet: [-2 + Math.round(la * 0.7), 2 + Math.round(lb * 0.7)] };   // feet: dónde está cada pata, desde el apoyo
}
