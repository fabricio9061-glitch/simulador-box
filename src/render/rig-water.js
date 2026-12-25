// Los del agua y las crías que todavía dependen de los padres, armados por partes y movidos por lo que hacen (ver
// critter-rig.js), como las demás criaturas: ningún cuadro está dibujado a mano.
// · el pez que salta: el cuerpo se arquea según va subiendo o cayendo (la cabeza apunta hacia donde va) y la cola
//   coletea rapidísimo en el aire;
// · el tiburón: la columna ondula de la cabeza a la cola (más rápido y más fuerte cuando persigue) y la aleta de arriba
//   se echa para atrás con la velocidad;
// · el pichón de golondrina: con hambre estira el cuello y abre el pico pidiendo comida, más cuando algo le llama la
//   atención (los padres que llegan); lleno, se acurruca y dormita;
// · la cría del mono, prendida del lomo de la madre: mira lo mismo que mira la madre, se acomoda, parpadea y mueve la cola.
import { FISH2, SHARK_FIN2, SWCHICK2, MONKEY2 } from './critter-art.js';
import { C, PI, clamp, frac, q, px, stamp, warp, tilt, bake, blink, line, oval, tri } from './rig-kit.js?v=245';

const sub = (rows, x0, x1, y0, y1) => rows.slice(y0, y1 + 1).map(r => r.slice(x0, x1 + 1));

// ---- pez que salta ----
// El dibujo mira a la derecha; la columna 0 es la cola. Cada columna baja según la curva del cuerpo.
const FIW = 15, FIH = 12, FOX = 1, FOY = 3;
export function fishDraw(c, s, t) {
  const sea = !!c.sea, rows = sea ? FISH2.sea : FISH2.lake, p = c.p ?? 0.5;
  const arch = q(clamp((p - 0.5) * 2.2, -1.2, 1.2), 4);                 // subiendo: la cola abajo; cayendo: la cola arriba
  const flick = Math.round(Math.sin(t * 38 + s.q * 9) * 1.4);            // la cola coletea en el aire
  const key = `${sea ? 1 : 0}${arch},${flick}`;
  const img = bake(s, key, FIW, FIH, () => {
    warp(rows, FOX, FOY, i => Math.round(arch * ((10 - Math.min(10, i)) / 10) ** 2 * 3) + (i < 3 ? flick : 0));
  });
  return { img, ax: FOX + 6, ay: FOY + 6 };
}

// ---- tiburón ----
const SBW = 64, SBH = 22, SOX = 2, SOY = 2;
// Cuerpo físico, como los demás: una columna de vértebras (cadena) que no es un dibujo torcido. La onda del nado corre de
// la cabeza a la cola y avanza según lo que nadó de verdad (más rápida y ancha cuando persigue); la cola tiene inercia:
// al arrancar queda atrás y al frenar sigue de largo; el cuerpo se ve de costado bajo el agua, con el lomo oscuro y la panza
// clara, la aleta pectoral que se abre al frenar, la cola con el lóbulo de arriba más largo, las branquias y el ojo; la
// aleta de arriba (que asoma del agua) se echa atrás con la velocidad y se mece con el cuerpo.
const SH = { back: '#3e4c5c', base: '#5a6a7a', belly: '#c8d0d8', fin: '#4a5a6a', dark: '#2a3440', eye: '#0e1218' };
const SH_N = 14, SH_L = 54;
const SH_R = i => { const u = i / (SH_N - 1); return u < 0.12 ? 1.6 + u * 18 : u < 0.4 ? 3.8 + (0.4 - u) * 1.2 : Math.max(0.8, 4.2 * (1 - (u - 0.4) / 0.6) ** 1.3); };
export function sharkDraw(c, s, t) {
  const hunt = c.s === 'hunt', dt = clamp(s.dt, 0, 0.05);
  const v = (s.v ?? 0) * 32;                                             // píxeles del dibujo por segundo
  s.sw = (s.sw ?? s.q * 10) + dt * (1.6 + v / 9 + (hunt ? 2.5 : 0));      // la onda avanza con lo que nada
  const amp = 0.9 + Math.min(1.8, v / 25) + (hunt ? 0.6 : 0);
  s.lag = (s.lag ?? 0) + ((clamp(-(s.ax ?? 0) * 0.6, -3, 3)) - (s.lag ?? 0)) * Math.min(1, dt * 3);   // la cola se queda atrás al arrancar
  const seg = SH_L / (SH_N - 1), P = [];
  for (let i = 0; i < SH_N; i++) {
    const u = i / (SH_N - 1), w = Math.sin(s.sw * 2 * PI - u * 5.2) * amp * u ** 1.5 + s.lag * u * u;
    P.push([SOX + SH_L + 2 - i * seg, SOY + 8 + w]);
  }
  const brake = clamp(-(s.ax ?? 0) * 0.15, 0, 1), gape = hunt && Math.sin(t * 3 + s.q * 5) > 0.6 ? 1 : 0;
  const key = P.map(p => Math.round(p[1] * 2)).join(',') + (brake > 0.4 ? 'b' : '') + gape;
  const img = bake(s, key, SBW, SBH, () => {
    const [tx, ty] = P[SH_N - 1], [qx, qy] = P[SH_N - 3], a = Math.atan2(ty - qy, tx - qx);
    const lobe = (ang, len, col) => line(tx, ty, tx + Math.cos(a + ang) * len, ty + Math.sin(a + ang) * len, col, 2);
    lobe(-0.95, 8, SH.fin); lobe(0.8, 5, SH.fin);                       // la cola: el lóbulo de arriba más largo
    for (let i = 0; i < SH_N - 1; i++) {                                 // el cuerpo, vértebra por vértebra
      const [x0, y0] = P[i], [x1, y1] = P[i + 1];
      for (let k = 0; k < 4; k++) { const f = k / 4, r = SH_R(i + f); oval(x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, r, r, SH.base); }
    }
    for (let i = 0; i < SH_N - 1; i++) {                                 // el lomo oscuro y la panza clara
      const [x, y] = P[i], r = SH_R(i);
      line(x - seg / 2, y - r + 0.6, x + seg / 2, y - r + 0.6, SH.back, Math.max(1, Math.round(r * 0.6)));
      if (i < SH_N * 0.6) line(x - seg / 2, y + r * 0.55, x + seg / 2, y + r * 0.55, SH.belly, Math.max(1, Math.round(r * 0.5)));
    }
    const [dx2, dy2] = P[Math.round(SH_N * 0.68)]; tri(dx2 - 1, dy2 - SH_R(SH_N * 0.68), dx2 - 3, dy2 - SH_R(SH_N * 0.68) - 2.5, dx2 + 1, dy2 - SH_R(SH_N * 0.68), SH.fin);   // la segunda aleta de arriba
    const [px0, py0] = P[3], fa = 0.55 - brake * 0.6;                    // la pectoral: se abre para frenar
    tri(px0, py0 + 2, px0 - Math.cos(fa) * 7, py0 + 2 + Math.sin(fa) * 7, px0 - 3, py0 + 3.5, SH.fin);
    const [hx, hy] = P[0];
    for (let g = 0; g < 3; g++) line(hx - 8 - g * 2, hy - 0.5, hx - 8 - g * 2, hy + 1, SH.back);   // las branquias
    px(Math.round(hx - 3), Math.round(hy - 1), SH.eye);
    line(hx - 4, hy + 1.6 + gape, hx, hy + 1, SH.dark);                   // la boca (abierta cuando ataca)
    if (gape) { line(hx - 4, hy + 2.5, hx - 1, hy + 2.5, '#e8e4dc'); }
  });
  // la aleta de arriba: se echa para atrás con la velocidad y se mece con la onda del cuerpo
  const f = (s.fin ??= {}); f.t = s.t; f.fps = s.fps; f.pick = s.pick;
  const lean = q(clamp(-(s.v ?? 0) * 0.08, -0.35, 0) + Math.sin(s.sw * 2 * PI - 1.6) * 0.06, 20);
  const fin = bake(f, `${lean}`, 16, 15, () => { tilt(lean, 6); stamp(SHARK_FIN2, 1, 1); tilt(0); });
  return { img, ax: SOX + 30, ay: SOY + 7, fin: { img: fin, ax: 7, ay: 13 } };
}

// ---- pichón de golondrina (en el nido) ----
const CHW = 11, CHH = 9, COX = 2, COY = 2;
const CH_HEAD = sub(SWCHICK2.a, 0, 6, 0, 2), CH_HEAD_SHUT = sub(SWCHICK2.b, 0, 6, 0, 2), CH_BODY = sub(SWCHICK2.a, 0, 6, 3, 4);
export function chickDraw(c, s, t) {
  const hungry = (c.vf ?? 1) < 0.92, beg = (hungry || s.att) && Math.sin(t * (hungry ? 7 : 4) + s.q * 6) > -0.2;
  const up = beg ? (Math.sin(t * 14 + s.q * 3) > 0 ? -2 : -1) : 0;      // estira el cuello pidiendo
  const doze = !beg && Math.sin(t * 0.7 + s.q * 5) > 0.3;
  const key = `${beg ? 1 : 0}${up}${doze ? 1 : 0}${blink(s, t) ? 1 : 0}`;
  const img = bake(s, key, CHW, CHH, () => {
    stamp(CH_BODY, COX, COY + 3);
    stamp(beg ? CH_HEAD : CH_HEAD_SHUT, COX, COY + up + (doze ? 1 : 0), doze ? { k: 'Z' } : null);
  });
  return { img, ax: COX + 3, ay: COY + 4 };
}

// ---- cría del mono en el lomo ----
const MB = MONKEY2.baby, MB_HEAD = sub(MB, 0, 7, 0, 3), MB_BODY = sub(MB, 0, 7, 4, 7);
const MBW = 12, MBH = 12, MOX = 2, MOY = 2;
export function babyDraw(c, s, t) {
  const look = s.att ? (s.att.behind ? -1 : 1) : Math.sin(t * 0.8 + s.q * 7) > 0.85 ? 1 : 0;   // mira lo mismo que la madre (o curiosea)
  const breathe = Math.sin(t * 3 + s.q * 4) > 0.6 ? 1 : 0, tail = Math.sin(t * 2.2 + s.q * 3) > 0 ? 1 : 0;
  const shut = blink(s, t, 1.5, 4);
  const key = `${look}${breathe}${tail}${shut ? 1 : 0}`;
  const img = bake(s, key, MBW, MBH, () => {
    stamp(MB_BODY, MOX, MOY + 4 + breathe, tail ? null : { M: '.' });
    if (!tail) px(MOX + 7, MOY + 6, C.M);                                 // la cola enroscada, para el otro lado
    stamp(MB_HEAD, MOX + look, MOY + breathe, shut ? { k: 'e' } : null);
  });
  return { img, ax: MOX + 4, ay: MOY + 8 };
}
