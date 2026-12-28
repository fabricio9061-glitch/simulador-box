// Los del agua y las crías que todavía dependen de los padres, armados por partes y movidos por lo que hacen (ver
// critter-rig.js), como las demás criaturas: ningún cuadro está dibujado a mano.
// · el pez que salta: el cuerpo se arquea según va subiendo o cayendo (la cabeza apunta hacia donde va) y la cola
//   coletea rapidísimo en el aire;
// · el tiburón: la columna ondula de la cabeza a la cola (más rápido y más fuerte cuando persigue) y la aleta de arriba
//   se echa para atrás con la velocidad;
// · el pichón de golondrina: con hambre estira el cuello y abre el pico pidiendo comida, más cuando algo le llama la
//   atención (los padres que llegan); lleno, se acurruca y dormita;
// · la cría del mono, prendida del lomo de la madre: mira lo mismo que mira la madre, se acomoda, parpadea y mueve la cola.
import { SWCHICK2, MONKEY2 } from './critter-art.js';
import { C, PI, clamp, q, px, stamp, bake, blink, line, put, origin } from './rig-kit.js?v=530';
import { tones } from './pixel-light.js?v=530';
import { flesh } from './flesh.js?v=530';
import { paintFish } from './fish.js?v=530';

const sub = (rows, x0, x1, y0, y1) => rows.slice(y0, y1 + 1).map(r => r.slice(x0, x1 + 1));

// ---- pez que salta ----
// El dibujo mira a la derecha (fish.js).
const FIW = 22, FIH = 18;
export function fishDraw(c, s, t) {
  const sp = c.sp ?? (c.sea ? 3 : 0), p = c.p ?? 0.5;
  const arch = q(clamp((p - 0.5) * 2.2, -1.2, 1.2), 4);                 // subiendo: la cola abajo; cayendo: la cola arriba
  const flick = Math.round(Math.sin(t * 38 + s.q * 9) * 1.4);            // la cola coletea en el aire
  const img = bake(s, `${sp}${arch},${flick}`, FIW, FIH, () => { origin(12, 9); paintFish(12, 2.9, { sp, arch, flick }); origin(0, 0); });
  return { img, ax: 11, ay: 10 };
}

// ---- tiburón ----
const SBW = 64, SBH = 26, SOX = 2, SOY = 5;
// Cuerpo físico, como los demás: una columna de vértebras (cadena) que no es un dibujo torcido. La onda del nado corre de
// la cabeza a la cola y avanza según lo que nadó de verdad (más rápida y ancha cuando persigue); la cola tiene inercia:
// al arrancar queda atrás y al frenar sigue de largo; el cuerpo se ve de costado bajo el agua, con el lomo oscuro y la panza
// clara, la aleta pectoral que se abre al frenar, la cola con el lóbulo de arriba más largo, las branquias y el ojo. Es el de
// costado (varado, saltando, en los íconos); bajo el agua se lo ve desde arriba (from-above.js).
const SH = { back: '#4b5b6b', base: '#738595', belly: '#e6eaec', fin: '#566777', dark: '#2a3440', eye: '#0e1218' };
const SH_N = 14, SH_L = 54;
const SH_R = i => { const u = i / (SH_N - 1); return u < 0.12 ? 1.8 + u * 28 : u < 0.4 ? 5 + (0.4 - u) * 1.2 : Math.max(0.8, 5.3 * (1 - (u - 0.4) / 0.6) ** 1.3); };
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
    const T = tones(SH.fin);
    // una aleta: nace en un tramo de A a B y termina en punta; el borde de adelante con luz, el de atrás en sombra
    const fin = (ax, ay, bx2, by2, px1, py1, C = T) => { const n = Math.ceil(Math.hypot(px1 - ax, py1 - ay) * 1.8); for (let i = 0; i <= n; i++) { const f = i / n, bow = Math.sin(f * PI) * 0.16, x0 = ax + (px1 - ax) * f, y0 = ay + (py1 - ay) * f, x1 = bx2 + (px1 - bx2) * f + (x0 - bx2) * bow, y1 = by2 + (py1 - by2) * f + (y0 - by2) * bow, m = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5)); for (let k = 0; k <= m; k++) put(x0 + (x1 - x0) * k / m, y0 + (y1 - y0) * k / m, C[k / m < 0.25 ? 4 : k / m > 0.75 ? 2 : 3]); } };
    const up = (ang, len) => [tx + Math.cos(a + ang) * len, ty + Math.sin(a + ang) * len];
    fin(tx + 2.5, ty - 0.8, tx - 0.5, ty + 0.6, ...up(0.95, 9)); fin(tx + 2.5, ty + 0.6, tx - 0.5, ty, ...up(-0.85, 6));   // la cola: el lóbulo de arriba más largo
    const at = i => [P[i][0], P[i][1], SH_R(i)], [d2x, d2y, d2r] = at(9), [vx, vy, vr] = at(8);
    fin(d2x + 1.5, d2y - d2r + 0.6, d2x - 1.5, d2y - d2r + 0.6, d2x - 3, d2y - d2r - 2.6); fin(vx + 1.5, vy + vr - 0.8, vx - 1.5, vy + vr - 0.8, vx - 3, vy + vr + 2);   // la segunda de arriba y la de abajo
    flesh(P.map((_, i) => at(i)), { base: SH.base, back: SH.back, belly: SH.belly, backAt: -0.12, bellyAt: 0.34 }, { fur: { n: 0.12, e: 0, s: 5 } });
    { const [x9, y9, r9] = at(5); fin(x9 + 4, y9 - r9 + 0.8, x9 - 3.5, y9 - r9 + 0.8, x9 - 4, y9 - r9 - 4.5); }   // la aleta del lomo, triangular
    const [px0, py0] = P[3], fa = 0.55 - brake * 0.6;                    // la pectoral: se abre para frenar
    fin(px0 + 2, py0 + 1.6, px0 - 2.2, py0 + 2.4, px0 - Math.cos(fa) * 9, py0 + 2 + Math.sin(fa) * 9);
    const [hx, hy] = P[0];
    for (let g = 0; g < 4; g++) line(hx - 8 - g * 1.6, hy - 0.8, hx - 8.6 - g * 1.6, hy + 1, g & 1 ? SH.back : SH.dark);   // las branquias
    px(Math.round(hx - 3), Math.round(hy - 1), SH.eye); px(Math.round(hx - 4), Math.round(hy - 2), SH.dark); px(Math.round(hx + 0.6), Math.round(hy - 0.6), SH.dark);
    line(hx - 5, hy + 2 + gape, hx - 1, hy + 1.4, SH.dark);               // la boca (abierta cuando ataca)
    if (gape) { line(hx - 5, hy + 3, hx - 2, hy + 3, '#8a3038'); for (let k = 0; k < 3; k++) px(Math.round(hx - 5 + k * 1.6), Math.round(hy + 2.4), '#ffffff'); }
  });
  return { img, ax: SOX + 30, ay: SOY + 7 };
}

// ---- orca ----
// De costado: negra arriba, la panza blanca que sube por el costado hacia la cola, la mancha del ojo y la montura gris. La cola se mueve de arriba abajo.
const OR = { back: '#1f262e', base: '#242b33', belly: '#eff1ec', fin: '#222930', white: '#f4f5f0', gray: '#96a2ac', eye: '#0c0f13' }, OBW = 82, OBH = 44, ORY = 23, ORL = 60, OR_N = 14;
const OR_R = i => { const u = i / (OR_N - 1); return u < 0.2 ? 3 + 5 * Math.sin(u / 0.2 * PI / 2) : u < 0.42 ? 8 + (u - 0.2) * 1.4 : Math.max(1.3, 8.3 * Math.max(0, 1 - (u - 0.42) / 0.58) ** 0.95); };
export function orcaDraw(c, s, t) {
  const dt = clamp(s.dt, 0, 0.05), bull = c.sex === 'M' && (c.sz ?? 1) > 0.8, dead = c.s === 'dead', up = c.s === 'spy' || c.s === 'breach';
  s.sw = (s.sw ?? s.q * 10) + dt * (c.s === 'breach' ? 1.4 : c.s === 'beached' ? 0.5 : 0.7);
  const amp = dead ? 0 : c.s === 'beached' ? 2.2 : up ? 1.2 : 2, seg = ORL / (OR_N - 1), nose = 16 + ORL, P = [];
  for (let i = 0; i < OR_N; i++) { const u = i / (OR_N - 1); P.push([nose - i * seg, ORY + Math.sin(s.sw * 2 * PI - u * 3.4) * amp * u ** 1.9 - (u > 0.6 ? (u - 0.6) * 5 : 0)]); }
  const img = bake(s, P.map(p => Math.round(p[1] * 2)).join() + (bull ? 'b' : '') + c.s[0], OBW, OBH, () => {
    const [tx, ty] = P[OR_N - 1], T = tones(OR.fin), at = i => [P[i][0], P[i][1], OR_R(i)];
    const fin = (ax, ay, bx, by, qx, qy, C = T) => { const n = Math.ceil(Math.hypot(qx - ax, qy - ay) * 2); for (let i = 0; i <= n; i++) { const f = i / n, x0 = ax + (qx - ax) * f, y0 = ay + (qy - ay) * f, x1 = bx + (qx - bx) * f, y1 = by + (qy - by) * f, m = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2)); for (let k = 0; k <= m; k++) put(x0 + (x1 - x0) * k / m, y0 + (y1 - y0) * k / m, C[k / m < 0.25 ? 4 : k / m > 0.75 ? 2 : 3]); } };
    fin(tx + 3, ty - 1, tx - 1, ty + 1, tx - 12, ty - 3.5); fin(tx + 3, ty + 1, tx, ty, tx - 9, ty + 3);                 // la cola, acostada: se ve de canto
    flesh(P.map((_, i) => at(i)), { base: OR.base, back: OR.back, belly: OR.back, backAt: -0.1, bellyAt: 0.9 }, { fur: { n: 0.06, e: 0, s: 5 } });
    const W = tones(OR.white), G = tones(OR.gray), skin = (u, v, C, k = 3) => { const q = clamp(u, 0, 0.999) * (OR_N - 1), i = Math.floor(q), f = q - i, r = OR_R(i) * (1 - f) + OR_R(i + 1) * f; put(P[i][0] * (1 - f) + P[i + 1][0] * f, P[i][1] * (1 - f) + P[i + 1][1] * f + v * r, C[k]); };
    for (let u = 0.03; u < 0.84; u += 0.006) {                            // el blanco: la garganta, la panza y la llama que sube por el costado
      const lim = u < 0.1 ? 0.3 : u < 0.3 ? 0.42 + Math.sin((u - 0.1) / 0.2 * PI) * 0.1 : u < 0.52 ? 0.6 : u < 0.74 ? 0.6 - Math.sin((u - 0.52) / 0.22 * PI / 2) * 0.62 : 0.1 + (u - 0.74) * 8, end = u < 0.56 ? 0.96 : 0.96 - (u - 0.56) * 2.4;
      for (let v = lim; v <= end; v += 0.05) skin(u, v, W, v > 0.8 ? 2 : v > 0.6 ? 3 : 4);
    }
    for (let u = 0.12; u < 0.24; u += 0.005) for (let v = -0.42; v < 0.08; v += 0.05) if (((u - 0.18) / 0.055) ** 2 + ((v + 0.16 + (u - 0.18) * 1.4) / 0.2) ** 2 < 1) skin(u, v, W, 4);   // la mancha del ojo
    for (let u = 0.47; u < 0.64; u += 0.006) for (let v = -0.95; v < -0.3; v += 0.06) if (v < -0.42 - (u - 0.5) * 1.6 + 0.18 * Math.sin((u - 0.47) * 18)) skin(u, v, G, v < -0.8 ? 4 : 3);   // la montura
    { const [x, y, r] = at(5), H = bull ? 16 : 8; if (bull) fin(x + 4, y - r + 1, x - 4.5, y - r + 1, x - 3, y - r - H); else { fin(x + 4, y - r + 1, x - 4, y - r + 1, x - 4, y - r - H * 0.8); fin(x - 1, y - r - H * 0.5, x - 4, y - r - H * 0.3, x - 6.5, y - r - H * 0.85); } }   // la aleta del lomo: altísima en el macho, curva en la hembra
    { const [x, y] = at(3); const L = bull ? 13 : 10.5; for (let d = 0; d <= L; d += 0.4) { const f = d / L, h = 3.1 * Math.sin(PI * (0.24 + f * 0.7)); for (let j = -h; j <= h; j += 0.4) put(x - 1 - d * 0.62 + j * 0.78, y + 3 + d * 0.78 + j * 0.62, T[j > h * 0.4 ? 4 : j < -h * 0.4 ? 2 : 3]); } }   // la del pecho: una paleta
    skin(0.105, -0.02, tones(OR.eye), 2); skin(0.12, -0.02, tones(OR.gray), 3);
    for (let u = 0.004; u < 0.09; u += 0.006) skin(u, 0.24 + u * 0.8, tones(OR.eye), 2);                          // la boca
  });
  return { img, ax: 48, ay: ORY + 4, nose };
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
