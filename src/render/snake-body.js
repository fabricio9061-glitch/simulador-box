// Las serpientes, vistas desde arriba y pintadas con el punto fino (la mitad del píxel de los demás animales: K).
// El cuerpo es una cadena que pasa por donde pasó la cabeza: las curvas quedan quietas contra el suelo y el cuerpo se desliza por ellas,
// también cuando dobla, sube o baja. La víbora cornuda anda de costado, levantando el cuerpo en lazos; la boa va casi derecha y despacio.
// Acá se arma la postura (los puntos del cuerpo) y se pinta: escamas, dibujo del lomo de cada una, cabeza con sus ojos, lengua y capuchón.
import { eyeInk } from './hurt-now.js?v=920';
import { spineBare } from './zombie-hurt.js?v=920';
import { px, put, peek, bake, clamp, foreground, hugs } from './rig-kit.js?v=920';
import { mix, shade } from './body.js?v=920';
import { tones, dimOf } from './pixel-light.js?v=920';
import { SPECIES } from '../data/species.js';

export const K = 2;                                                       // puntos finos por píxel de los demás animales
const TILE = 32 * K;                                                      // una casilla, en puntos finos
// len: largo de la adulta; r: medio grosor; amp, wave: alto y largo de las curvas; neck: el cuello; tail: qué parte es la cola en punta
const FORM = {
  snake: { len: 52, r: 2, amp: 3.8, wave: 21, neck: 0.8, tail: 0.3 },
  viper: { len: 54, r: 2.45, amp: 4.7, wave: 17.5, neck: 0.5, tail: 0.24 },
  cobra: { len: 74, r: 2.5, amp: 4.9, wave: 30, neck: 0.9, tail: 0.28 },
  boa: { len: 118, r: 4.3, amp: 6.2, wave: 47, neck: 0.6, tail: 0.22 },
};
const N = 48;                                                             // puntos del cuerpo, de la cabeza (0) a la cola
const RED = '#c8303c';
const hash = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };

// ---- los colores ----
const PAL = new Map();
function palette(sp, c) {
  const key = sp + c + eyeInk(''); let P = PAL.get(key); if (P) return P;   // el ojo del zombie es otro
  const t = tones;
  if (sp === 'snake') P = { base: t(c), back: t(shade(c, 0.86)), side: t(mix(c, '#e6e0a8', 0.35)), belly: t('#dcd8a6'), dark: t('#23281a'), mark: t('#f0d050'), eye: eyeInk('#e8b83a') };
  else if (sp === 'viper') P = { base: t(c), back: t(mix(c, '#ecd8ae', 0.3)), side: t(mix(c, '#f4e6c6', 0.5)), belly: t('#f0e4c8'), dark: t(mix(c, '#7a4a28', 0.66)), mark: t(mix(c, '#4a2c1a', 0.78)), horn: t('#f6ead0'), eye: eyeInk('#f0a828') };
  else if (sp === 'cobra') P = { base: t(c), back: t(shade(c, 0.82)), side: t(mix(c, '#d8b878', 0.4)), belly: t('#dcc48c'), dark: t(mix(c, '#241810', 0.62)), mark: t(mix(c, '#e2c890', 0.6)), eye: eyeInk('#d8902c') };
  else P = { base: t(c), back: t(mix(c, '#d8bc90', 0.4)), side: t(mix(c, '#e6d4b0', 0.35)), belly: t('#e4d6b4'), dark: t('#4a2c1c'), mark: t('#8e3322'), cream: t('#ecd6a4'), eye: eyeInk('#c8b48c') };
  PAL.set(key, P); return P;
}
// Qué color va en el lomo: u de la nariz a la cola en grosores del cuerpo (así el dibujo crece con ella), f lo mismo de 0 a 1, v de -1 a 1 a lo ancho.
function skin(sp, P, u, f, v) {
  const a = Math.abs(v), per = (len, off = 0) => { const q = (u + off) / len; return [Math.floor(q), q - Math.floor(q) - 0.5]; };
  if (sp === 'snake') {                                                   // oliva, el collar amarillo con su media luna negra, y dos hileras de puntos negros
    if (u < 5) return a > 0.12 ? P.mark : P.base;
    if (u < 6.6) return P.dark;
    const [n, q] = per(1.7), [, z] = per(1.7, 0.85);
    if (a > 0.5 && a < 0.95 && Math.abs(q) < 0.2 + hash(n) * 0.08) return P.dark;
    if (a < 0.3 && Math.abs(z) < 0.15) return P.dark;
    return a > 0.72 ? P.side : a < 0.34 ? P.back : P.base;
  }
  if (sp === 'viper') {                                                   // arena, con manchas cuadradas pardas en el lomo, puntos a los costados y la punta de la cola negra
    if (f > 0.95) return P.mark;
    const [n, q] = per(2.7), [, z] = per(2.7, 1.35), d = Math.abs(q);     // sillas parejas y separadas, más oscuras en el borde; en la cola se vuelven anillos
    if (a < (f > 0.84 ? 1 : 0.62) && d < 0.25 + hash(n) * 0.04) return a > 0.4 || d > 0.17 ? P.mark : P.dark;
    if (a > 0.7 && Math.abs(z) < 0.13) return P.dark;
    return a > 0.62 ? P.side : P.back;
  }
  if (sp === 'cobra') {                                                   // parda y lustrosa, con anillos más claros y una banda oscura en el cuello
    if (u < 2.6) return P.back;
    if (u > 7.4 && u < 10.4) return P.dark;
    const [n, q] = per(5.2);
    if (n > 1 && Math.abs(q) < 0.12) return P.mark;
    return hash(Math.floor(u * 1.5) * 7 + Math.floor((v + 1) * 2) * 31) > 0.86 ? P.dark : a > 0.7 ? P.side : a < 0.3 ? P.back : P.base;
  }
  if (u < 2.8) return a < 0.2 || (a > 0.62 && u > 0.7) ? P.dark : P.back; // boa: la raya de la cabeza y la que le cruza el ojo
  const red = f > 0.74, [, q] = per(red ? 2.6 : 3.5), d = Math.abs(q), [, z] = per(red ? 2.6 : 3.5, red ? 1.3 : 1.75);
  const w = a < 0.75 ? 0.3 - a * 0.16 : 0.13 + (a - 0.75) * 0.6;          // la silla de montar: ancha arriba, angosta al medio y abierta abajo
  if (d < w) return !red && a < 0.3 && d < 0.09 ? P.cream : d > w - 0.07 ? P.dark : red ? P.mark : P.dark;
  if (red && d < w + 0.09) return P.cream;
  if (a > 0.6 && Math.abs(z) < 0.1) return P.dark;                        // los rombos del costado
  return a > 0.7 ? P.side : a < 0.4 ? P.back : P.base;
}

// ---- pintarla ----
const BW = 152, OWN = new Int16Array(BW * BW), DD = new Float32Array(BW * BW), UU = new Float32Array(BW * BW), VV = new Float32Array(BW * BW), LIT = new Float32Array(BW * BW), RR = new Float32Array(BW * BW);
// S: [x, y, medio grosor, alto sobre el suelo, cuánto muestra la panza (-1..1: de qué lado)] de la cabeza a la cola, ya en el lienzo de w × h.
function paintChain(S, w, h, sp, P, { flip = false, plain = null, from = 0, only = null } = {}) {
  for (let j = 0; j < h; j++) OWN.fill(0, j * BW, j * BW + w);
  const n = S.length, L = [0], r0 = S.r0;
  for (let i = 1; i < n; i++) L.push(L[i - 1] + (S[i].step ?? Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1])));
  const all = L[n - 1] || 1;
  for (let i = n - 2; i >= from; i--) {                                      // de la cola a la cabeza: lo de adelante pasa por arriba
    if (only && !only[i]) continue;
    const A = S[i], B = S[i + 1], dx = B[0] - A[0], dy = B[1] - A[1], l2 = dx * dx + dy * dy || 1e-6, l = Math.sqrt(l2), R0 = Math.max(A[2], B[2]);
    const x0 = Math.max(0, Math.floor(Math.min(A[0], B[0]) - R0)), x1 = Math.min(w - 1, Math.ceil(Math.max(A[0], B[0]) + R0)), y0 = Math.max(0, Math.floor(Math.min(A[1], B[1]) - R0)), y1 = Math.min(h - 1, Math.ceil(Math.max(A[1], B[1]) + R0));
    for (let j = y0; j <= y1; j++) for (let k = x0; k <= x1; k++) {
      const X = k + 0.5 - A[0], Y = j + 0.5 - A[1], t = clamp((X * dx + Y * dy) / l2, 0, 1), r = A[2] + (B[2] - A[2]) * t, ox = X - dx * t, oy = Y - dy * t, d = Math.sqrt(ox * ox + oy * oy) / r;
      if (d > 1) continue;
      const q = j * BW + k, u = L[i] + (L[i + 1] - L[i]) * t;
      if (OWN[q] && Math.abs(UU[q] - u) < r * 2.4 && DD[q] <= d) continue;   // el mismo tramo: vale el punto más cercano; otro tramo: lo tapa
      const bend = A[4] || 0;
      OWN[q] = i + 1; DD[q] = d; UU[q] = u; RR[q] = r;
      VV[q] = bend ? clamp(ox / r, -1, 1) : clamp((-(oy + r * 0.22) * dx + ox * dy) / l / r * -1, -1, 1);   // el lomo, un poco corrido hacia arriba: se la mira desde el sur
      LIT[q] = -oy / r * 0.72 - ox / r * 0.18 + Math.sqrt(1 - d * d) * 0.55 - 0.08;
    }
  }
  for (let j = 0; j < h; j++) for (let k = 0; k < w; k++) {
    const q = j * BW + k; if (!OWN[q]) continue;
    const A = S[OWN[q] - 1], u = UU[q], v = VV[q], r = RR[q], low = flip || (A[4] && v * A[4] > 0.02);
    let T = plain ?? (low ? (sp === 'cobra' && A[4] && u / r0 > 6.2 && u / r0 < 7.6 ? P.dark : P.belly) : skin(sp, P, u / r0, u / all, v)), lit = LIT[q];
    if (low) { if (Math.floor(u / 2) & 1) lit -= 0.4; }                  // los escudos anchos de la panza
    else if (!plain && Math.abs(v) < 0.8 && (Math.floor(u / 1.6 + 60) + Math.floor(v * r + 60)) % 3 === 0) lit += sp === 'viper' ? 0.12 : 0.3;   // el brillo de las escamas
    let lv = lit > 1.02 ? 5 : lit > 0.62 ? 4 : lit > -0.06 ? 3 : lit > -0.5 ? 2 : 1;
    let c = T[lv];
    for (const [a, b] of [[0, -1], [1, 0], [-1, 0], [0, 1]]) {            // donde un tramo pasa por arriba de otro: su sombra en el de abajo
      const X = k + a, Y = j + b; if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
      const o = Y * BW + X; if (OWN[o] && UU[q] - UU[o] > r * 3) { c = dimOf(b < 0 ? dimOf(c) : c); break; }
    }
    put(k, j, c);
  }
}
// ---- la cabeza ----
// Tiene su propia forma, no es el final del cuerpo: medio ancho (1: la parte más ancha) de la punta del hocico (0) a la nuca (1).
const HEAD = {
  snake: { long: 3.1, w: 1.22, at: [[0, 0.5], [0.12, 0.74], [0.35, 0.92], [0.62, 1], [0.84, 0.94], [1, 0.72]], eye: 0.4 },
  viper: { long: 2.6, w: 1.56, at: [[0, 0.44], [0.1, 0.6], [0.34, 0.74], [0.7, 1], [0.86, 0.9], [1, 0.42]], eye: 0.4, horns: true },   // punta de flecha: quijadas anchas y cuello fino
  cobra: { long: 2.9, w: 1.25, at: [[0, 0.46], [0.08, 0.7], [0.2, 0.86], [0.4, 0.95], [0.66, 1], [0.86, 0.95], [1, 0.8]], eye: 0.34 },               // ancha, chata y de hocico redondo
  boa: { long: 3.3, w: 1.08, at: [[0, 0.5], [0.08, 0.68], [0.3, 0.76], [0.64, 1], [0.84, 0.95], [1, 0.6]], eye: 0.3 },
};
const wide = (H, q) => { const A = H.at; let k = 1; while (k < A.length - 1 && A[k][0] < q) k++; const [q0, a] = A[k - 1], [q1, b] = A[k]; return a + (b - a) * clamp((q - q0) / (q1 - q0), 0, 1); };
const levelOf = lit => (lit > 1.02 ? 5 : lit > 0.62 ? 4 : lit > -0.06 ? 3 : lit > -0.5 ? 2 : 1);
// El dibujo de arriba de la cabeza: q del hocico a la nuca, v de -1 a 1 a lo ancho.
function crown(sp, P, q, v) {
  const a = Math.abs(v);
  if (sp === 'viper') return q > 0.44 && a > 0.5 && a < 0.85 ? P.dark : a > 0.8 ? P.side : P.back;   // la raya del ojo a la quijada
  if (sp === 'snake') return a > 0.72 ? P.side : P.back;
  if (sp === 'cobra') return a > 0.8 ? P.side : a < 0.3 && q > 0.3 ? P.back : P.base;
  return a < 0.16 || (a > 0.6 && a < 0.9 && q > 0.22) ? P.dark : a > 0.88 ? P.side : P.back;
}
function headOn(S, w, h, sp, P, o) {
  const H = HEAD[sp], W = Math.max(1.7, S.hw), L = S.hl, A = S[0], B = S[S.nape], C = S[S.nape + 3], l1 = Math.hypot(A[0] - B[0], A[1] - B[1]) || 1, l2 = Math.hypot(B[0] - C[0], B[1] - C[1]) || 1;
  const a = Math.atan2((A[1] - B[1]) / l1 + (B[1] - C[1]) / l2 * 0.7, (A[0] - B[0]) / l1 + (B[0] - C[0]) / l2 * 0.7), ca = Math.cos(a), sa = Math.sin(a), x = B[0] + ca * L * 0.86, y = B[1] + sa * L * 0.86;   // sale derecha del cuello
  for (let i = 0; i < S.nape; i++) { const q = 1 - i / S.nape; S[i][0] = B[0] + (x - B[0]) * q; S[i][1] = B[1] + (y - B[1]) * q; S[i][2] = W * wide(H, 1 - q); }   // (la sombra sigue a la cabeza)
  const at = (f, s) => [Math.floor(x + ca * f - sa * s), Math.floor(y + sa * f + ca * s)];
  if (o.gape) { for (const s of [-1, 0, 1]) { const [mx, my] = at(0.8, s * 1.2); px(mx, my, s ? '#8a2830' : '#e8a0a0'); } }
  const R = L + W + 1;
  for (let j = Math.max(0, Math.floor(y - R)); j <= Math.min(h - 1, y + R); j++) for (let i = Math.max(0, Math.floor(x - R)); i <= Math.min(w - 1, x + R); i++) {
    const X = i + 0.5 - x, Y = j + 0.5 - y, q = -(X * ca + Y * sa) / L, s = -X * sa + Y * ca; if (q < 0 || q > 1) continue;
    const m = wide(H, q) * W, v = s / m; if (Math.abs(v) > 1) continue;
    const T = o.flip ? P.belly : crown(sp, P, q, v), lit = -ca * v * 0.72 + sa * v * 0.18 + Math.sqrt(1 - v * v) * 0.6 + (0.5 - Math.abs(q - 0.5)) * 0.3 - 0.12;
    put(i, j, T[levelOf(lit)]);
  }
  if (H.horns) {                                                           // apoyada sobre su cuerpo del mismo color no se distinguía: su sombra la recorta
    const out = (i, j) => { const X = i + 0.5 - x, Y = j + 0.5 - y, q = -(X * ca + Y * sa) / L; return q < 0 || q > 0.9 || Math.abs(-X * sa + Y * ca) > wide(H, q) * W; };
    for (let j = Math.floor(y - R); j <= y + R; j++) for (let i = Math.floor(x - R); i <= x + R; i++) if (peek(i, j) && out(i, j) && -((i + 0.5 - x) * ca + (j + 0.5 - y) * sa) < L * 0.85 && (!out(i - 1, j) || !out(i + 1, j) || !out(i, j - 1) || !out(i, j + 1))) put(i, j, P.mark[1]);
  }
  const de = -L * H.eye, se = W * wide(H, H.eye);
  for (const side of [-1, 1]) {                                           // los ojos, uno a cada lado; el que queda detrás de la cabeza asoma apenas
    const [ex, ey] = at(de, side * se * 0.72), back = side * ca < -0.55, fx = Math.abs(ca) > 0.5 ? Math.sign(ca) : 0, fy = fx ? 0 : Math.sign(sa);
    if (o.flip) { if (!back) { px(ex, ey, '#4a4030'); px(ex - 1, ey, '#efe6c8'); } continue; }
    if (o.shut) { px(ex, ey, '#2a2018'); px(ex - fx, ey - fy, '#2a2018'); if (!H.horns) continue; }
    else { px(ex - fx, ey - fy, P.eye); px(ex, ey, '#120e0a'); }
    if (H.horns) horn(ex, ey, fx ? -fx : Math.sign(ex - x) || side, L > 8 ? 3 : 2, P);
  }
  if (!o.flip && L > 8) for (const s of [-1, 1]) { const [nx, ny] = at(-L * 0.09, s * W * 0.26); put(nx, ny, P.dark[1]); }   // la nariz
  if (o.tongue) lick(at, 0.4);
}
// El cuerno de la víbora: una escama en punta parada arriba del ojo. Siempre apunta al cielo, un poco para atrás, y lleva al lado su sombra para que se lea contra la cabeza.
function horn(ex, ey, back, tall, P) {
  for (let i = 1; i <= tall; i++) {
    const x = ex + (i > 1 ? back : 0);
    put(x, ey - i, P.horn[i === 1 ? 2 : i === tall ? 5 : 4]);
    if (peek(x - back, ey - i)) put(x - back, ey - i, P.mark[2]);
  }
}
function lick(at, from) {
  for (let i = 0; i < 4; i++) { const [tx, ty] = at(from + i, 0); px(tx, ty, RED); }
  for (const s of [-1, 1]) { const [tx, ty] = at(from + 4.6, s * 1.4); px(tx, ty, RED); }
}
// La cobra parada: la cabeza queda acostada arriba del capuchón, mirando al frente, y se la ve de costado. dir: 1 o -1.
function headSide(x, y, W, dir, P, o) {
  const L = Math.max(8, Math.round(W * 3.2)), up = Math.max(2, Math.round(W * 0.92)), dn = Math.max(2, Math.round(W * 0.7)), X = Math.round(x), Y = Math.round(y);
  const p = (f, j, c) => put(X + (dir > 0 ? f : -f - 1), Y + j, c);
  for (let f = 0; f < L; f++) {
    const q = f / (L - 1), top = -Math.round(up * (q < 0.12 ? 0.7 : q < 0.6 ? 1 : 1 - (q - 0.6) * 1.1)), low = Math.round(dn * (q < 0.7 ? 1 : 1 - (q - 0.7) * 1.3)), mouth = o.gape ? 0 : 1;
    const gap = o.gape && q > 0.45 ? Math.round((q - 0.45) * 5) : 0;
    for (let j = top; j < low; j++) {
      const lip = j >= mouth - 1, c = j < 0 && !lip ? (j === top ? P.back[4] : j === top + 1 ? P.base[4] : P.base[3]) : j === mouth && q > 0.3 && !o.gape ? P.dark[2] : lip && j < mouth ? P.side[3] : P.belly[j === low - 1 ? 2 : 3];
      p(f, j >= mouth ? j + gap : j, c);
    }
    if (gap) for (let j = 0; j < gap; j++) p(f, mouth + j, j ? '#8a2830' : '#e8a0a0');
  }
  for (let f = 1; f < L * 0.62; f++) p(f, dn, P.belly[1]);                // la sombra de la quijada sobre la garganta
  const e = Math.round(L * 0.6); p(e, -1, tonesOne('#120e0a')); p(e - 1, -1, tonesOne(P.eye)); p(e - 1, 0, P.dark[1]);   // el ojo, con la lágrima oscura abajo
  p(L - 2, -1, P.dark[1]);
  if (o.tongue) lick((f, s) => [X + dir * Math.round(L + f) - (dir > 0 ? 0 : 1), Y + 1 + Math.round(s)], 0);
}
const ONE = new Map(), tonesOne = c => { let v = ONE.get(c); if (v == null) ONE.set(c, v = tones(c)[3]); return v; };
// El grosor en cada punto: el cuello, el cuerpo y la cola que se afina. f de 0 (nariz) a 1; hl: qué parte es la cabeza, que se pinta aparte.
function girth(F, f, hl, meal) {
  if (f < hl) return F.neck * 0.9;
  const g = f - hl, up = Math.min(1, g / 0.24), t = f > 1 - F.tail ? (1 - f) / F.tail : 1;
  return (F.neck + (1 - F.neck) * up * (2 - up)) * (0.16 + 0.84 * Math.pow(t, 0.7)) + (meal ? meal * Math.exp(-(((f - 0.42) / 0.09) ** 2)) : 0);
}

// Cuánto mide la cabeza de una con ese grosor de cuerpo.
function size(S, sp, r) { S.hw = r * HEAD[sp].w; S.hl = S.hw * HEAD[sp].long; }

// Apretando a alguien: la cabeza lo tiene mordido de arriba, dos o tres vueltas le rodean el cuerpo (una mitad por detrás y la otra por delante: el agarrado queda en el medio, como manda
// embrace.js) y lo que sobra queda en el suelo alrededor. A cada extremo asoma la presa. → [puntos, cuáles van por delante]
function wound(len, r, foe, face, t) {
  const H = Math.max(foe.half, r * 1.5), T = Math.max(foe.tall, r * 2), n = clamp(Math.round(H * 0.8 / (r * 1.7)), 1, 3), beat = Math.sin(t * 3) * 0.5, Rz = T * 0.46 + r * 0.5 + beat, Ry = r * 1.5, cz = T * 0.44 + r * 0.3, W = Math.min(H * 0.42, n * r * 1.05), path = [], front = [];
  const add = (x, y, z, f) => { path.push([x * face, y, Math.max(0, z)]); front.push(f); };
  for (let i = 0; i <= 8; i++) { const u = i / 8; add(W + r * 2.4 * (1 - u), Ry * 0.6, cz + Rz * (0.55 + 0.45 * u), true); }                      // la cabeza y el cuello, apoyados encima
  for (let i = 1, M = n * 40; i <= M; i++) { const a = 1.571 - i / 40 * 6.283; add(W - 2 * W * i / M, Math.cos(a) * Ry, cz + Math.sin(a) * Rz, Math.cos(a) > 0.05 || i < 3); }
  const X = H * 0.75 + r * 1.6, Y = r * 2.6, a0 = 3.5; for (let i = 0; i <= 120; i++) { const a = a0 + i / 40 * 2.6, k = 1 + i / 260, u = Math.min(1, i / 14), P0 = [-W, 0, cz + Rz]; add(P0[0] + (Math.cos(a) * X * k - P0[0]) * u, Math.sin(a) * Y * k * u - (1 - u) * Ry, P0[2] * (1 - u) ** 2, Math.sin(a) > 0 && u === 1); }
  const pts = [], fr = []; let j = 0, acc = 0; for (let i = 0; i < N; i++) {
    const d = i / (N - 1) * len, L = k => Math.hypot(path[k + 1][0] - path[k][0], path[k + 1][1] - path[k][1], path[k + 1][2] - path[k][2]); while (j < path.length - 2 && acc + L(j) < d) acc += L(j++);
    const q = Math.min(1, (d - acc) / (L(j) || 1)), A = path[j], B = path[j + 1]; pts.push([A[0] + (B[0] - A[0]) * q, A[1] + (B[1] - A[1]) * q, A[2] + (B[2] - A[2]) * q, 0]); fr.push(front[j]);
  }
  return [pts, fr];
}

// ---- la postura ----
// s: lo que recuerda (de motion, en rig-kit); act: qué hace (activity, en rig.js). Devuelve el lienzo. Con .k (puntos finos por píxel) y .drop (cuántos puntos sobresale por debajo de los pies).
export function snakeCanvas(s, act, o) {
  const t = o.t / 1000, sp = o.species, F = FORM[sp], k = (o.shrink ?? 1) / (SPECIES[sp].scale ?? 1), len = Math.min(132, F.len * k), r = F.r * Math.pow(k, 0.7), face = o.face ?? 1;
  const asleep = act === 'sleep' || act === 'lie', coil = act === 'coil', squeeze = act === 'squeeze', horned = sp === 'viper', nest = horned && (act === 'wriggle' || act === 'buried'), rasp = horned && (act === 'snarl' || act === 'hes' || act === 'bite'), rolled = asleep || coil || squeeze || nest || rasp || act === 'pose', hoodUp = F === FORM.cobra && (act === 'hood' || act === 'pose'), belly = act === 'belly' || act === 'writhe', climb = act === 'climb';
  const c = o.color ?? SPECIES[sp].colors[0], P = palette(sp, c), hl = Math.min(0.2, r * 3.4 / len), seg = len / (N - 1);
  // cuánto levanta el cuello, el mordisco y la lengua
  const want = hoodUp ? 2 : act === 'pose' ? 1 : act === 'stalk' || act === 'bite' || act === 'snarl' || act === 'alert' || act === 'stare' || act === 'hes' || act === 'air' ? 1 : 0, ease = s.fresh === false ? Math.min(1, s.dt * 6) : 1;
  s.rs = (s.rs ?? 0) + (want - (s.rs ?? 0)) * ease;
  if (act === 'bite' && t >= (s.lungeAt ?? 0)) { s.lungeU = t + 0.15; s.lungeAt = t + 0.4 + Math.random() * 0.8; }
  if (o.zu != null) { s.lungeAt = t + 1; s.lungeU = o.zu > -2 && o.zu < 9 ? t + 0.1 : 0; }   // el zombie muerde cuando le toca (zombie-acts.js)
  const bite = t < (s.lungeU ?? 0); s.lg = (s.lg ?? 0) + ((bite ? 1 : 0) - (s.lg ?? 0)) * Math.min(1, s.dt * 26);
  if (t >= (s.tongueAt ?? 0)) { s.tongueU = t + 0.3 + Math.random() * 0.3; s.tongueAt = t + (1 + Math.random() * 3) / (want ? 3 : 1); }
  const tongue = belly || act === 'pose' || (!asleep && !bite && t < s.tongueU && Math.sin(t * 45) > -0.3);

  const sunk = act === 'buried' ? 1 : nest ? clamp((o.brain?.job?.dug ?? 0) / 40, 0, 0.98) : 0, shut = asleep || (act === 'buried' && Math.sin(t * 0.9 + s.q * 7) > 0.97);   // cuánto se hundió en la arena

  // Por dónde pasó: el camino de la cabeza, en puntos finos del mundo. La cabeza va adelante del lugar donde está el animal, media serpiente.
  const X = o.x * TILE, Y = o.y * TILE, lead = len * 0.46;
  if (!s.way || Math.hypot(X - s.wx, Y - s.wy) > TILE * 2) { s.dir = face > 0 ? 0 : Math.PI; s.way = []; for (let i = 0; i < 60; i++) s.way.push([X + Math.cos(s.dir) * (lead - i * len / 40), Y + Math.sin(s.dir) * (lead - i * len / 40)]); s.arc = 0; }
  const mx = X - s.wx, my = Y - s.wy, go = Math.hypot(mx, my);
  if (go > 0.02) { let d = Math.atan2(my, mx) - s.dir; d = Math.atan2(Math.sin(d), Math.cos(d)); s.dir += clamp(d, -1, 1) * Math.min(1, go * 0.12 + s.dt * 2.2); }
  s.wx = X; s.wy = Y;
  const hx = X + Math.cos(s.dir) * lead, hy = Y + Math.sin(s.dir) * lead, top = s.way[0], mv = Math.hypot(hx - top[0], hy - top[1]);
  if (mv > 1) { s.way.unshift([hx, hy]); s.arc += mv; let l = 0, i = 1; while (i < s.way.length && l < len * 1.5) { l += Math.hypot(s.way[i][0] - s.way[i - 1][0], s.way[i][1] - s.way[i - 1][1]); i++; } s.way.length = i; }
  const rest = go < 0.02; s.still = (s.still ?? 0) + ((rest ? 1 : 0) - (s.still ?? 0)) * Math.min(1, s.dt * 1.5);

  const pts = [], side = sp === 'viper' && !rolled && !belly, ang = s.dir, ca = Math.cos(ang), sa = Math.sin(ang), up = s.rs, wig = act === 'wriggle' ? t * 9 : act === 'writhe' ? t * 13 : 0;
  const prey = squeeze && o.foe?.id != null && o.foe.d < 14 ? o.foe : null; let ahead = null;
  if (prey) { const [L, F1] = wound(len, r, prey, face, t); pts.push(...L); ahead = F1; }
  else if (rolled && horned && !squeeze && !coil) {                            // la víbora, enroscada chata: vueltas parejas, pegadas una a la otra, y la cabeza apoyada encima mirando para afuera
    const p = r * 1.8, in2 = p * p * 0.1, R2 = in2 + len * p / 3.1416, breath = asleep || nest ? Math.sin(t * 1.1) * 0.15 : 0, end = Math.sqrt(R2) * 6.283 / p, R1 = Math.sqrt(R2);
    for (let i = 0; i < N; i++) {
      const f = i / (N - 1), R0 = Math.sqrt(in2 + (R2 - in2) * f), turn = R0 * 6.283 / p, rub = rasp ? Math.sin(t * 7 + Math.floor((end - turn) / 6.283) * 3.14) * 0.16 : nest && act === 'wriggle' ? Math.sin(t * 9) * 0.12 : 0, a = turn - end + 4.3 + rub;   // al raspar, cada vuelta se frota contra la de al lado
      let x = Math.cos(a) * (R0 + breath) * 1.12 * face, y = Math.sin(a) * (R0 + breath) * 0.76, z = (1 - f) * r * 0.9;
      if (f < 0.2) { const q = 1 - f / 0.2, e1 = q * q * (3 - 2 * q); x += ((R1 * (nest ? 1.12 : asleep ? 0.85 : 0.8) + s.lg * r * 6) * face - x) * e1; y += (R1 * (nest ? 0.34 : asleep ? 0.04 : -0.05) - y) * e1; z += q * r * (nest ? 0.6 : asleep ? 2 : 2.4); }
      pts.push([x, y - r * 0.6, z, 0]);
    }
  } else if (rolled) {                                                           // enroscada: una espiral en el suelo, la cabeza al medio y arriba. Apretando: las vueltas una sobre otra
    const base = Math.max(r * 2.3, len / (squeeze ? 17 : 13)), turns = squeeze ? 2.6 : Math.min(2.9, len / (base * 4.6)), beat = squeeze ? Math.sin(t * 3) * 0.7 : Math.sin(t * 1.1) * 0.25, fx = face;
    for (let i = 0; i < N; i++) {
      const f = i / (N - 1), R1 = squeeze ? base * 1.02 + beat : base * (0.3 + 1.05 * Math.sqrt(f)) + beat * 0.5, a = -0.35 + f * turns * 6.283, lift = squeeze ? (1 - f) * r * 5.4 : (1 - f) * r * 1.5;
      let x = Math.cos(a) * R1 * 1.18 * fx, y = Math.sin(a) * R1 * (squeeze ? 0.5 : 0.66), z = lift;
      if (f < 0.2 && !hoodUp) { const q = 1 - f / 0.2, e1 = q * q * (3 - 2 * q); x += (base * (squeeze ? 1.45 : act === 'pose' ? 1.25 : 0.95) * fx - x) * e1; y += (base * (squeeze ? 0.1 : act === 'pose' ? 0.15 : 0.42) - y) * e1; z += q * r * (act === 'pose' ? 2.6 : 0.7); }   // la cabeza apoyada en la vuelta de afuera
      if (coil && f > 0.86) { const q = (f - 0.86) / 0.14; y += q * base * 1.1; }                                           // la punta de la cola, colgando de la rama
      pts.push([x, y - r * 0.6, z, 0]);
    }
  } else if (climb) {
    for (let i = 0; i < N; i++) { const f = i / (N - 1), a = f * len; pts.push([Math.sin((a + t * 14) / F.wave * 6.283) * F.amp * 0.8, 0, (len - a) * 0.8, 0]); }
  } else {
    let j = 0, acc = 0; const W = s.way, sway = 1 - s.still * 0.12;
    const wave = a => { const q = (s.arc - a + wig * 4) / F.wave * 6.283; return Math.sin(q) + 0.18 * Math.sin(q * 0.43 + 1); };
    for (let i = 0; i < N; i++) {
      const d = i * seg * (side ? 0.62 : 0.88);
      while (j < W.length - 2 && acc + Math.hypot(W[j + 1][0] - W[j][0], W[j + 1][1] - W[j][1]) < d) { acc += Math.hypot(W[j + 1][0] - W[j][0], W[j + 1][1] - W[j][1]); j++; }
      const A = W[j], B = W[j + 1] ?? A, l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, q = (d - acc) / l, tx = (A[0] - B[0]) / l, ty = (A[1] - B[1]) / l, f = i / (N - 1);
      let x = A[0] + (B[0] - A[0]) * q - X, y = A[1] + (B[1] - A[1]) * q - Y, z = 0;
      const hold = Math.min(1, f / 0.14), amp = F.amp * Math.pow(k, 0.9) * hold * (0.75 + 0.35 * Math.min(1, f * 2)) * (1 - Math.max(0, f - 0.8) * 1.5) * sway * (belly ? 1.6 : 1) * (act === 'writhe' ? 1.7 + 0.5 * Math.sin(t * 5) : 1);
      if (side) {                                                         // de costado: el cuerpo cruzado respecto de para donde va, y los lazos que no pisan van por el aire
        const m = 0.85, dd = lead * 0.9 - d, cx = ca * m + sa * 0.62, cy = sa * m - ca * 0.62, w = wave(d); x = cx * dd - cy * w * amp; y = cy * dd * 0.85 + cx * w * amp;
        z = Math.max(0, Math.sin((s.arc - d) / F.wave * 6.283 + 0.8)) * 3 * (1 - s.still);
      } else { const w = wave(d) * amp; x += -ty * w; y += tx * w; }
      pts.push([x, y, z, 0]);
    }
    if (side) for (let i = Math.round(N * 0.2); i > 0; i--) {              // el cuerpo va cruzado, pero la cabeza mira para donde va
      const A = pts[i + 1], B = pts[i], C = pts[i - 1], q = clamp(1.3 - i / (N * 0.2), 0, 1), l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; let x = (B[0] - A[0]) / l * (1 - q) + ca * q, y = (B[1] - A[1]) / l * (1 - q) + sa * q; const m = Math.hypot(x, y) || 1; C[0] = B[0] + x / m * seg; C[1] = B[1] + y / m * seg;
    }
  }
  if (up > 0.02 && !squeeze && !coil && !asleep && !nest && !rasp && !(act === 'pose' && !hoodUp)) {                        // el cuello en alto: en S para tirar el mordisco, o parada como la cobra
    const high = hoodUp || up > 1.05, m = Math.round(N * (high ? 0.34 : 0.26)), B = pts[m], e2 = Math.min(1, up), H = high ? len * 0.24 * (up / 2) : r * (side ? 1.3 : 2.4), dx = act === 'pose' ? face : ca, dy = act === 'pose' ? 0.25 : sa, sw = high ? Math.sin(t * 1.3) * 1.2 : 0;
    for (let i = 0; i < m; i++) {
      const f = 1 - i / m, s2 = high ? Math.min(1, f * 1.18) : f, kink = high ? 0 : Math.sin(f * 6.283) * r * (side ? 1.2 : 1.9), fwd = (high ? Math.max(0, f - 0.8) * 5 * r * 2 + Math.sin(f * 2.6) * r * 0.9 : f * r * 3.4) + s.lg * f * r * 5;
      const x = B[0] + dx * fwd - dy * kink + sw * f, y = B[1] + dy * fwd * 0.8 + dx * kink * 0.7, z = B[2] + H * (high ? Math.sin(s2 * 1.571) : f * f * (3 - 2 * f)) * (1 - s.lg * 0.5);
      const P0 = pts[i]; pts[i] = [P0[0] + (x - P0[0]) * e2, P0[1] + (y - P0[1]) * e2, P0[2] + (z - P0[2]) * e2, high && f > 0.12 ? Math.sign(dx || 1) * Math.min(1, up - 1) : 0];
    }
  }
  // de una postura a la otra se acomoda, no salta
  const mode = prey ? 'wound' : nest ? 'nest' : rasp ? 'rasp' : rolled ? act : climb ? 'climb' : 'path';
  if (s.mode !== mode) { s.easeAt = s.mode && s.fresh === false ? t : -9; s.mode = mode; }
  const e = t - s.easeAt; if (s.cur && e < 1.1) { const q = Math.min(1, s.dt * (3 + e * 14)); pts.forEach((p, i) => { const O = s.cur[i]; for (let n = 0; n < 3; n++) p[n] = O[n] + (p[n] - O[n]) * q; }); }
  s.cur = pts; s.fresh = false;

  const hood = hoodUp || up > 1.05 ? clamp((up - 1.1) / 0.8, 0, 1) : 0, S = pts.map(([x, y, z, b], i) => {
    const f = i / (N - 1); let g = r * girth(F, f, hl, o.fed);
    if (hood && f > hl * 0.8 && f < 0.26) g += r * 1.25 * hood * Math.sin((f - hl * 0.8) / (0.26 - hl * 0.8) * Math.PI) ** 0.8;   // el capuchón: las costillas del cuello, abiertas
    return [x * face, y - z, Math.max(0.55, g), z, b * face];
  });
  let x1 = 0, y0 = 0, y1 = 0; for (const p of S) { x1 = Math.max(x1, Math.abs(p[0]) + p[2]); y0 = Math.min(y0, p[1] - p[2]); y1 = Math.max(y1, p[1] + p[2]); }
  const w = Math.min(152, Math.ceil((x1 + 6) / 8) * 16), drop = Math.ceil((y1 + (coil ? 5 : 3)) / 6) * 6, h = Math.min(152, drop + Math.ceil((8 - y0) / 6) * 6);
  const key = [sunk ? Math.round(sunk * 24) + (shut ? 'o' : '') : '', sp, c, act === 'pose' || coil || belly ? act : '', w, h, drop, tongue ? 1 : 0, asleep ? 1 : 0, bite ? 1 : 0, S.map(p => Math.round(p[0] * 1.5) + ',' + Math.round(p[1] * 1.5)).join(';')].join('|');
  const q = S.map(p => Object.assign([p[0] + w / 2, p[1] + h - drop, p[2], p[3], p[4]], { step: seg })); q.r0 = r; size(q, sp, r);
  if (prey) hugs(prey.id);
  let drawn = false; const img = bake(s, key, w, h, () => {
    drawn = true; s.shadow = { pts: q, w, h };
    const nape = q.nape = Math.max(1, Math.round(q.hl * 0.8 / seg)), reared = hood > 0.25;
    paintChain(sunk ? Object.assign(q.slice(0, Math.max(nape + 2, Math.round(N * (1 - sunk)))), { r0: r }) : q, w, h, sp, P, { flip: belly, from: nape }); if (!sunk) spineBare(q);   // se hunde de la cola para adelante
    if (reared) { headSide(q[nape][0], q[nape][1], q.hw, 1, P, { gape: bite, tongue }); return; }
    const own = ahead && q.map(p => [...p]);                             // (headOn mueve los puntos del cuello: cada pasada, con los suyos)
    headOn(q, w, h, sp, P, { shut, flip: belly, gape: bite || belly, tongue });
    if (ahead) foreground(() => { paintChain(q, w, h, sp, P, { from: nape, only: ahead }); headOn(Object.assign(own.map(p => [...p]), { nape, hw: q.hw, hl: q.hl }), w, h, sp, P, { shut, tongue }); });
  });
  if (sunk) { const e = inSand(s, img, q, sunk, w, h, drawn); e.k = K; e.drop = drop; e.shade = null; return e; }
  img.k = K; img.drop = drop; img.shade = coil ? null : s.shadow;   // la rama la dibuja su árbol (in-trees.js)
  return img;
}
// Hundida en la arena: no se pinta arena de un color fijo (sobre tierra oscura quedaba un ladrillo), sino luces y sombras transparentes sobre el
// suelo que haya. Se ve el relieve de la rosca tapada, y afuera quedan los ojos, los cuernitos y el hocico; la nuca se pierde en la arena.
const LIFT = [255, 240, 206], DIP = [52, 32, 34];
function inSand(s, img, q, sunk, w, h, drawn) {
  const e = s.sand ??= { c: document.createElement('canvas') };
  if (!drawn && e.of === img && e.c.width === img.width && e.c.height === img.height) return e.c;
  const W = img.width, H = img.height, pic = new ImageData(W, H), D = pic.data, nape = q.nape, first = Math.max(nape, Math.round(N * (1 - sunk)));
  e.of = img; e.c.width = W; e.c.height = H;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    let best = 9, bx = 0, by = 0;
    for (let n = first; n < N; n++) { const A = q[n], R = A[2] + 1, dx = (i - 0.5 - A[0]) / R, dy = (j - 0.5 - A[1]) / R, d = dx * dx + dy * dy; if (d < best) { best = d; bx = dx; by = dy; } }
    if (best > 1) continue;
    const grain = hash(i * 13.7 + j * 71.3), lit = -by * 0.8 - bx * 0.45 + (grain - 0.5) * 0.5; if (Math.abs(lit) < 0.3 || (best > 0.7 && grain > 0.72)) continue;
    const T = lit > 0 ? LIFT : DIP, o = (j * W + i) * 4; D[o] = T[0]; D[o + 1] = T[1]; D[o + 2] = T[2]; D[o + 3] = Math.min(1, Math.abs(lit)) * (lit > 0 ? 88 : 96);
  }
  const g = e.c.getContext('2d'), A = q[0], B = q[nape]; g.putImageData(pic, 0, 0);
  const top = s.top ??= document.createElement('canvas'); top.width = W; top.height = H; const k = top.getContext('2d'); k.drawImage(img, 0, 0);
  if (sunk >= 1) {                                                         // la arena le tapa la nuca, con el borde desparejo
    const l = Math.hypot(A[0] - B[0], A[1] - B[1]) || 1, dx = (A[0] - B[0]) / l, dy = (A[1] - B[1]) / l; k.globalCompositeOperation = 'destination-out';
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if ((i - 0.5 - B[0]) * dx + (j - 0.5 - B[1]) * dy < l * 0.14 + hash(i * 5.1 + j * 17.3) * 2.2 && j > B[1] - 5 - q.hw) k.fillRect(i, j, 1, 1);
  }
  g.drawImage(top, 0, 0); return e.c;
}
// La sombra: el mismo cuerpo contra el suelo, corrido hacia el sureste. Lo que va por el aire la tiene separada.
const SH = new WeakMap();
export function snakeShadow(img) {
  const d = img.shade; if (!d) return null;
  let e = SH.get(img); if (!e) SH.set(img, e = { c: document.createElement('canvas') });
  if (e.of === d) return e.c;
  e.of = d; e.c.width = d.w + 2; e.c.height = d.h + 2; const W = d.w + 2, H = d.h + 2, pic = new ImageData(W, H), px = new Uint32Array(pic.data.buffer);   // renglones de puntos, sin pasar uno por uno por el lienzo
  for (const [x, y, r, z] of d.pts) { const R = r * 0.95; for (let j = Math.floor(-R); j <= R; j++) { const q = Math.sqrt(Math.max(0, R * R - j * j)); const Y = Math.round(y + z + 2.5 + j), X = Math.round(x + 2 - q); if (Y >= 0 && Y < H) px.fill(0xff000000, Y * W + Math.max(0, Math.min(W, X)), Y * W + Math.max(0, Math.min(W, X + Math.max(1, Math.round(q * 2))))); } }
  e.c.getContext('2d').putImageData(pic, 0, 0);
  return e.c;
}
// Muerta: floja, en curvas sueltas, con un tramo que quedó panza arriba (dead.js). Pinta en el lienzo de w × h, con el pie en (gx, gy).
export function snakeDead(sp, color, k0, seed, w, h, gx, gy, bare = false) {   // bare: solo dónde queda el cuerpo, sin pintarlo (para el esqueleto)
  const F = FORM[sp], k = k0 / (SPECIES[sp].scale ?? 1), len = Math.min(132, F.len * k), r = F.r * Math.pow(k, 0.7), hl = Math.min(0.2, r * 3.4 / len), P = palette(sp, color), n = N, S = [];
  const wide = Math.min(w - 24, len * (sp === 'viper' ? 0.86 : 0.74)), amp = Math.min(h / 2 - r - 3, Math.sqrt(Math.max(0, len * len - wide * wide)) / 8.5);
  for (let i = 0; i < n; i++) { const f = i / (n - 1), q = f * 10.5 + seed * 2; S.push(Object.assign([gx + wide / 2 - 3 - f * wide + Math.cos(q * 2) * 1.8, gy - h / 2 + 1 + Math.sin(q) * amp * (0.55 + 0.45 * Math.sin(f * 3)), Math.max(0.55, r * girth(F, f, hl)), 0, 0], { step: len / (n - 1) })); }
  const low = Math.max(...S.map(q => q[1] + q[2])); for (const q of S) q[1] += gy - 1 - low;   // apoyada: lo más bajo del cuerpo toca el suelo
  S.r0 = r; size(S, sp, r); if (sp === 'viper') S.hl *= 0.9;
  if (bare) return { S, wide, len };
  S.nape = 3; paintChain(S, w, h, sp, P, { from: 3 });
  const mid = S.slice(17, 28); mid.r0 = r; paintChain(mid, w, h, sp, P, { flip: true });
  headOn(S, w, h, sp, P, { shut: true });
  return { S, wide, len };
}
