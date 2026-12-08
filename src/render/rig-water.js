// Los del agua y las crías que todavía dependen de los padres, armados por partes y movidos por lo que hacen (ver
// critter-rig.js), como las demás criaturas: ningún cuadro está dibujado a mano.
// · el pez que salta: el cuerpo se arquea según va subiendo o cayendo (la cabeza apunta hacia donde va) y la cola
//   coletea rapidísimo en el aire;
// · el tiburón: la columna ondula de la cabeza a la cola (más rápido y más fuerte cuando persigue) y la aleta de arriba
//   se echa para atrás con la velocidad;
// · el pichón de golondrina: con hambre estira el cuello y abre el pico pidiendo comida, más cuando algo le llama la
//   atención (los padres que llegan); lleno, se acurruca y dormita;
// · la cría del mono, prendida del lomo de la madre: mira lo mismo que mira la madre, se acomoda, parpadea y mueve la cola.
import { FISH2, SHARK_BODY2, SHARK_FIN2, SWCHICK2, MONKEY2 } from './critter-art.js';
import { C, PI, clamp, frac, q, px, stamp, warp, tilt, bake, blink } from './rig-kit.js';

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
// El cuerpo (58 columnas, la cola a la izquierda) y la aleta van en dos lienzos: el cuerpo se ve bajo el agua, la aleta arriba.
const SBW = 60, SBH = 19, SOX = 1, SOY = 2;
export function sharkDraw(c, s, t) {
  const hunt = c.s === 'hunt', sp = hunt ? 9 : 4.5, amp = hunt ? 1.6 : 1;
  s.sw = (s.sw ?? s.q * 10) + s.dt * sp;                                 // la onda que recorre la columna
  const ph = Math.round(frac(s.sw / (2 * PI)) * 12) / 12 * 2 * PI;
  const key = `${Math.round(ph * 10)},${hunt ? 1 : 0}`;
  const img = bake(s, key, SBW, SBH, () => {
    warp(SHARK_BODY2, SOX, SOY, i => { const k = (58 - i) / 58; return Math.round(Math.sin(ph - i * 0.16) * amp * k * k * 2); });
  });
  // la aleta: se echa para atrás con la velocidad y se mece con la onda del cuerpo
  const f = (s.fin ??= {}); f.t = s.t; f.fps = s.fps; f.pick = s.pick;
  const lean = q(clamp(-(s.v ?? 0) * 0.08, -0.35, 0) + Math.sin(ph) * 0.05, 20);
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
