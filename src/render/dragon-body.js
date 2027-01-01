// El cuerpo del dragón: cuatro patas, cuello en S, cuernos, cola larga con púa y dos alas de piel sobre dedos de hueso, como las del murciélago.
// Echado y dormido, caminando, comiendo, rugiendo, volando (vacío o con una presa en las garras) y en picada: todo sale de los mismos huesos.
// Mide unos 7 metros de la nariz a la punta de la cola: el cuerpo como el de un elefante. La llama no está acá: drawFlame, en dragon-fire.js.
import { bake, R, line, blink, clamp, now, stepOn, foot, TAU } from './rig-kit.js?v=903';
import { flesh, limb, voval } from './flesh.js?v=903';
import { mix, shade } from './body.js?v=903';
import { bitePhase, fed } from './zombie-acts.js?v=903';

const W = 150, H = 150, GROUND = 138;
// Cada uno nace de un color: [escamas, lomo, panza, piel del ala, hueso, cuerno]
export const COATS = [
  { base: '#a63a2e', back: '#742530', belly: '#dfab66', skin: '#c4573a', bone: '#7c2a30', horn: '#ecdcb4', name: 'rojo' },
  { base: '#53803e', back: '#33583a', belly: '#d2c684', skin: '#8aa04c', bone: '#365a3a', horn: '#e6dcb8', name: 'verde' },
  { base: '#4a4c64', back: '#2f3148', belly: '#a596a4', skin: '#7c4a66', bone: '#33344c', horn: '#cfc8c4', name: 'negro' },
  { base: '#b07c3e', back: '#7c4f30', belly: '#efd8a2', skin: '#d29a52', bone: '#80522f', horn: '#f4e8cc', name: 'dorado' },
];
// El zombie: las escamas apagadas y verdosas, el ala rota, las costillas a la vista, un ojo blanco y la boca siempre abierta.
const ROT = COATS.map(C => ({ ...C, base: mix(C.base, '#6d7350', 0.62), back: mix(C.back, '#3f4636', 0.6), belly: mix(C.belly, '#8d8a66', 0.66), skin: mix(C.skin, '#6a6a4c', 0.6), bone: mix(C.bone, '#4a4a3a', 0.55), horn: mix(C.horn, '#a39a78', 0.5), rot: 1 }));
const ribs = S => { for (let i = 0; i < 4; i++) { const [x, y, q] = S[1], X = x - 2 + i * 5; limb(X, y - q * 0.35, X + 2, y + q * 0.7, 2, 1, '#d8cfae'); R(X + 2, y - q * 0.2, 2, q * 0.7, '#4a2422'); } voval(S[3][0] - 1, S[3][1] - 3, 3, 2.4, { base: '#6e2526', back: '#8c3230' }, {}); };
const mixP = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const curve = (P, n, r0, r1) => {                                          // una curva por cuatro puntos, con el grosor que va cambiando
  const out = [];
  for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t; out.push([a * P[0][0] + b * P[1][0] + c * P[2][0] + d * P[3][0], a * P[0][1] + b * P[1][1] + c * P[2][1] + d * P[3][1], r0 + (r1 - r0) * t]); }
  return out;
};
// La piel entre dos dedos: tirante contra el de adelante (clara) y floja atrás, con el borde comido para adentro.
export function web(O, A, B, col, sag) {
  const cx = (A[0] + B[0]) / 2 + (O[0] - (A[0] + B[0]) / 2) * sag, cy = (A[1] + B[1]) / 2 + (O[1] - (A[1] + B[1]) / 2) * sag, edge = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10, u = 1 - t; edge.push([u * u * A[0] + 2 * u * t * cx + t * t * B[0], u * u * A[1] + 2 * u * t * cy + t * t * B[1]]); }
  const x0 = Math.floor(Math.min(O[0], ...edge.map(p => p[0]))), x1 = Math.ceil(Math.max(O[0], ...edge.map(p => p[0]))), y0 = Math.floor(Math.min(O[1], ...edge.map(p => p[1]))), y1 = Math.ceil(Math.max(O[1], ...edge.map(p => p[1])));
  const T = [shade(col, 1.16), col, shade(col, 0.88), shade(col, 0.76)];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const px = x + 0.5 - O[0], py = y + 0.5 - O[1];
    for (let i = 0; i < 10; i++) {
      const a = edge[i], b = edge[i + 1], ax = a[0] - O[0], ay = a[1] - O[1], bx = b[0] - O[0], by = b[1] - O[1], D = ax * by - ay * bx; if (Math.abs(D) < 1e-6) continue;
      const m = (px * by - py * bx) / D, n = (ax * py - ay * px) / D; if (m < -0.02 || n < -0.02 || m + n > 1.02) continue;
      const v = (i + n / (m + n || 1)) / 10, far = m + n; R(x, y, 1, 1, T[clamp(Math.floor(v * 3.2 + (far > 0.86 ? 0.9 : 0)), 0, 3)]); break;
    }
  }
}
// S hombro, K muñeca, F las tres puntas, E dónde se pega al costado.
function wing(S, K, F, E, C, dim, back = false) {
  if (C.rot && !dim) { const f1 = F[1], m = mixP(K, f1, 0.62); F = [F[0], m, F[2]]; }   // un dedo quebrado: la piel queda con un mordisco
  const skin = dim ? shade(C.skin, 0.66) : C.skin, bone = dim ? shade(C.bone, 0.8) : C.bone;
  web(K, F[2], E, skin, 0.3); web(E, S, K, skin, 0.05); web(K, F[1], F[2], skin, 0.34); web(K, F[0], F[1], skin, 0.34);
  for (const [i, f] of F.entries()) { limb(K[0], K[1], f[0], f[1], i ? 1.6 : 2.2, 1, bone); }
  limb(S[0], S[1], K[0], K[1], 5, 3, bone, 0, !dim && !back); R(K[0], K[1] - 3, 2, 2, C.horn); R(K[0] + 1, K[1] - 4, 1, 1, C.horn);   // la uña de la muñeca
}
// El ala abierta en un momento del aleteo: e 1 arriba … -1 abajo; lag: las puntas llegan después. side: 1 la de acá, -1 la de atrás.
function openWing(S, e, lag, side, E, C) {
  const K = [S[0] - 1 + 5 * (1 - Math.abs(e)), S[1] - 31 * e + side * 9 * (1 - Math.abs(e) * 0.6)], q = 1 - Math.abs(lag), v1 = [-(0.42 + 0.5 * q), -lag + side * 0.34 * q], vb = [-1, 0.4 * lag + side * 0.06];
  const tip = (k, L) => { const v = mixP(v1, vb, k), l = Math.hypot(...v) || 1, z = L * (0.8 + 0.2 * Math.abs(lag)); return [K[0] + v[0] / l * z, K[1] + v[1] / l * z]; };
  wing(S, K, [tip(0, 50), tip(0.4, 48), tip(0.78, 42)], E, C, side < 0, true);
}
// La pata: muslo gordo, caña fina y garras. (x, y) cadera, (fx, fy) el pie.
function leg(x, y, fx, fy, C, hind, dim) {
  const c = dim ? shade(C.base, 0.68) : C.base, len = hind ? 25 : 24, dx = fx - x, dy = fy - 3 - y, d = Math.hypot(dx, dy) || 1, k = d < len ? Math.sqrt(len * len - d * d) / 2 : 0, b = hind ? 1 : -1;
  const mx = (x + fx) / 2 + dy / d * k * b, my = (y + fy - 3) / 2 - dx / d * k * b;
  voval(x + (hind ? 1 : 0), y - 1, hind ? 7.5 : 6, hind ? 9 : 8, { base: c, back: c, belly: c }, dim ? {} : { bias: 0.05 }); limb(x, y, mx, my, hind ? 11 : 9, 5, c, 0, !dim, y + 5); limb(mx, my, fx - 1, fy - 3, 5, 4, c, dim ? 0 : 0);
  R(fx - 3, fy - 4, 7, 3, c); R(fx - 2, fy - 4, 5, 1, shade(c, 1.15));
  for (let i = 0; i < 3; i++) { R(fx - 1 + i * 2, fy - 1, 1, 1, C.horn); R(fx + 4, fy - 2, 1, 1, C.horn); }
}
// La cabeza, armada de lado y girada (a: para abajo es positivo). open: la boca de 0 a 1. Devuelve por dónde sale el fuego.
function head(x, y, a, open, C, eye, male, k = 1) {
  const ca = Math.cos(a), sa = Math.sin(a), at = (u, v) => [x + (u * ca - v * sa) * k, y + (u * sa + v * ca) * k], P = (u, v, r) => [...at(u, v), r * k], dot = (u, v, c, n = 1) => { const p = at(u, v); R(p[0], p[1], n, n, c); };
  const jaw = open * 0.55, j = (u, v, r) => { const du = u - 1, q = Math.cos(jaw), z = Math.sin(jaw); return P(1 + du * q - (v - 2) * z, 2 + du * z + (v - 2) * q, r); };
  const horn = (dv, c) => { const L = male ? 15 : 11, p0 = at(-2, -4 + dv), p1 = at(-9, -8 + dv), p2 = at(-2 - L, -8.5 + dv * 0.6); limb(...p0, ...p1, 3.4 * k, 2.4 * k, c); limb(...p1, ...p2, 2.4 * k, 1, c); };
  horn(-1.5, shade(C.horn, 0.72));
  if (open > 0.15) { const m0 = at(3, 2.5), m1 = j(14, 2.8, 1); line(m0[0], m0[1], m1[0], m1[1], '#7c2430', 2); const t0 = at(13, 3); line(m0[0], m0[1], t0[0], t0[1], '#4a1420', 2); }
  flesh([j(0, 3.4, 3), j(8, 4, 2.2), j(15, 3.4, 1.4)], { base: C.belly, back: C.base, belly: C.belly, backAt: -0.2 }, { fur: { n: 0.1 } });
  if (open > 0.15) for (const u of [8, 11, 14]) { const p = j(u, 1.5, 1); R(p[0], p[1] - 1, 1, 2, '#fbf3dc'); }
  flesh([P(-1, 0, 5.2), P(5, 0.2, 4.4), P(11, 1, 3), P(17, 1.6, 2.4)], { base: C.base, back: C.back, belly: C.base, backAt: -0.45 }, { fur: { n: 0.14, s: 2 }, seam: true });
  for (const u of [6, 9, 12, 15]) dot(u, 3.9, '#fbf3dc');                   // los colmillos de arriba asoman siempre
  dot(17, -0.6, shade(C.base, 1.2), 2); dot(18, 0.4, '#2a1218');            // la nariz
  { const p0 = at(1, -4.4), p1 = at(7, -3.2); limb(...p0, ...p1, 2.6 * k, 1.4, C.back); }   // el ceño
  if (C.rot) { dot(3, -3, '#241c18', 4); dot(4, -2, '#e6ecb4', 2); dot(9, -1, '#6e2526', 3); dot(10, 0, '#8c3230', 2); dot(13, 5, '#8c1f22'); dot(11, 6, '#6e181c'); if (C.fed) { dot(15, 5, '#8c1f22', 2); dot(12, 7, '#a62a2a', 2); dot(17, 4, '#8c1f22', 2); } if (C.chunk) { dot(17, 5, '#a32c2c', 4); dot(18, 5, '#d25a4c', 2); dot(20, 8, '#e8ddc4', 2); } }
  else if (eye) { dot(4, -2, '#ffcf3a', 2); dot(5, -2, '#241014'); dot(5, -1, '#241014'); } else { dot(4, -1.4, shade(C.back, 0.7)); dot(5, -1.2, shade(C.back, 0.7)); dot(6, -1.4, shade(C.back, 0.7)); }
  horn(0.5, C.horn); for (const [u, v] of [[-3, 3], [-5, 1]]) { const p0 = at(u, v), p1 = at(u - 5, v + 1.5); limb(...p0, ...p1, 2 * k, 1, C.back); }   // las puntas de la mejilla
  return at(18, 3 + open * 2);
}
const spikes = (S, C, r, big, skip = 1) => { for (let i = skip; i < S.length - 1; i++) { const [x, y, q] = S[i], n = S[i + 1], dx = n[0] - x, dy = n[1] - y, d = Math.hypot(dx, dy) || 1, s = dx >= 0 ? 1 : -1, nx = dy / d * s, ny = -dx / d * s, h = big * r(i); limb(x + nx * (q - 1), y + ny * (q - 1), x + nx * (q + h) - 2, y + ny * (q + h), 3, 1, C.horn); } };
const plates = (S, C) => { for (let i = 1; i < S.length - 1; i++) { const [x, y, q] = S[i], n = S[i + 1], dx = n[0] - x, dy = n[1] - y, d = Math.hypot(dx, dy) || 1, s = dx >= 0 ? 1 : -1, nx = -dy / d * s, ny = dx / d * s; line(x + nx * q * 0.45, y + ny * q * 0.45, x + nx * q * 0.9, y + ny * q * 0.9, shade(C.belly, 0.78), 1); } };   // las placas de la panza
function tail(P, C, r0, seam) {
  const S = curve(P, 12, r0, 1.4); flesh(S, { base: C.base, back: C.back, belly: C.belly, bellyAt: 0.45, backAt: -0.5 }, { fur: { n: 0.14, s: 2.4 }, seam });
  spikes(S, C, i => 1 - i / 15, 3.6, 1); const a = S[12], b = S[10], d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, ux = (a[0] - b[0]) / d, uy = (a[1] - b[1]) / d;
  for (const s of [-1, 1]) limb(a[0] - ux, a[1] - uy, a[0] + ux * 2 - uy * 4 * s, a[1] + uy * 2 + ux * 4 * s, 3, 1, C.horn); limb(a[0], a[1], a[0] + ux * 7, a[1] + uy * 7, 3, 1, C.horn);
}
export const airborne = c => c.mad?.z ? (c.z ?? 0) > 0.3 : c.s === 'up' || c.s === 'soar' || c.s === 'dive' || c.s === 'haul' || c.s === 'raid' || c.s === 'grip' || (c.s === 'home' && (c.z ?? 0) > 0.05) || (c.z ?? 0) > 0.3;
export function dragonBody(c, s, t, o) {
  s.zoom = 1;                                                             // es grande: la lupa del retrato no hace falta (y no entraría)
  const zed = !!c.mad?.z, zu = zed ? s.zu : null, zp = zu != null ? bitePhase(zu) : null, C = zed ? { ...ROT[c.tint ?? 0], fed: fed(c.mad), chunk: zp?.chunk > 0.2 ? 1 : 0 } : COATS[c.tint ?? 0], male = c.sex !== 'F', tick = o?.tick ?? 0, fire = (c.flameAt ?? -99) <= tick && tick - (c.flameAt ?? -99) < FLAME, roar = tick - (c.roarAt ?? -99) < 50 && tick >= (c.roarAt ?? 0), kid = c.young ? 1.28 : 1, breath = Math.sin(t * (c.s === 'sleep' ? 1.1 : 1.9) + s.q * 6);
  if (airborne(c) || c.aloft) return flying(c, s, t, C, male, fire || roar, kid, breath);
  const low = zed ? (tick < (c.mad.rise ?? 0) ? 1 : 0) : c.s === 'sleep' || c.s === 'lie' ? 1 : 0, eat = c.s === 'eat' || c.s === 'gift' && c.ate, walk = !low && s.v > 0.12, ph = walk ? stepOn(s, 46, 2.2) : s.ph, chew = eat ? Math.sin(t * 5 + s.q * 5) : 0, open = zp ? zp.jaw : zed ? (low ? 0 : 0.35 + 0.3 * Math.max(0, Math.sin(t * 2.2))) : fire || roar ? 1 : eat ? Math.max(0, chew) * 0.5 : 0;
  const lk = low ? -1 : now(s, 'look', t, 4, 12, 2.4), sway = Math.sin(t * 0.9 + s.q * 9), shut = !zed && (c.s === 'sleep' || blink(s, t));
  const key = `g${c.tint}${male ? 1 : 0}${c.young ? 1 : 0}${c.s}|${walk ? Math.round((ph % 1) * 16) : ''}|${Math.round(breath * 2)}|${Math.round(sway * 3)}|${Math.round(open * 4)}|${Math.round(chew * 3)}|${lk < 0 ? '' : Math.round(lk * 6)}|${shut ? 1 : 0}`;
  let mouth = s.mouth ?? [120, 60];
  const zk = zed ? `z${low}${C.fed ? 1 : 0}${C.chunk}${zp ? Math.round(zu * 2) : ''}` : '';
  const img = bake(s, key + zk, W, H, () => {
    const G = GROUND, d = low * 17, b = breath * 0.5, bob = walk ? Math.abs(Math.sin(ph * TAU * 2)) * 1.2 : 0, y = v => v + 16 + d + bob, body = [[50, y(92), 9.5 + b], [62, y(91), 11 + b], [76, y(88), 11.6 + b], [84, y(84), 9.5]];
    const sleep = c.s === 'sleep', L = lk < 0 ? 0 : Math.sin(Math.min(1, lk * 3) * Math.PI / 2) * (lk > 0.8 ? (1 - lk) * 5 : 1);
    const Z = !zed ? null : low ? [112, G - 7, 0.06] : !zp ? [112 + sway, y(76) + sway * 2, 0.5] : [104 - zp.back * 12 + zp.on * 8 - zp.tear * 3, y(56) - zp.back * 12 + zp.on * 42 + zp.shake * 3, 0.15 - zp.back * 0.35 + zp.on * 0.55 + zp.shake * 0.12];   // la cabeza colgando; al morder se alza, cae encima, sacude y arranca
    const HD = Z ? Z : sleep ? [112, G - 7, 0.06] : eat ? [113, G - 9 + chew * 1.5, 0.55] : fire || roar ? [110, y(60), 0.05] : c.s === 'lie' ? [104, y(56) + sway * 0.7, 0.1] : [106 + (walk ? Math.sin(ph * TAU * 2) : 0), y(56) - L * 4 + (walk ? 4 : 0), 0.12 - L * 0.3];
    const neck = curve(Z && !low ? [[82, y(82)], [104, y(74)], [92, HD[1] - (zp ? 4 : 14)], [HD[0] - 1, HD[1] + 1]] : sleep || zed ? [[82, y(84)], [104, G - 30], [92, G - 6], [HD[0] - 2, HD[1]]] : eat ? [[82, y(82)], [104, y(66)], [104, y(88)], [HD[0] - 2, HD[1]]] : [[82, y(82)], [104, y(80)], [86, HD[1] + 10], [HD[0] - 1, HD[1] + 1]], 9, 8.6, 4.4);
    const tl = low ? [[46, y(92)], [16, G - 12], [2, G + 3], [58, G - 2]] : [[46, y(90)], [30, y(92)], [24, G - 2 + sway], [5, G - 9 - sway * 3]];
    if (low) { leg(80, y(94), 97, G - 1, C, false, true); } else for (const [x, off, hind] of [[54, 0.5, true], [80, 0, false]]) { const f = walk ? foot(ph, off, 0.66, 19, 5) : [hind ? 5 : 4, 0]; leg(x, y(94), x + 2 + f[0], G - 2 - f[1], C, hind, true); }
    const F0 = [[34, y(82)], [30, y(90)], [40, y(97)]], K = [80, y(64) + b];
    wing([78, y(80)], [K[0] - 3, K[1] - 3], F0.map(p => [p[0] - 2, p[1] - 4]), [58, y(84)], C, true);
    if (!low) tail(tl, C, 7.5);
    flesh(body, { base: C.base, back: C.back, belly: C.belly, backAt: -0.45, bellyAt: 0.5 }, { fur: { n: 0.15, s: 2.8, e: 0.4 } }); plates(body, C);
    flesh(neck, { base: C.base, back: C.back, belly: C.belly, backAt: -0.45, bellyAt: 0.35 }, { fur: { n: 0.14, s: 2.4 } }); plates(neck, C); spikes(neck, C, i => 1 - i * 0.05, 4, 3);
    if (low) { voval(52, y(95), 9, 8, { base: C.base, back: C.back, backAt: -0.5 }, { seam: true }); leg(50, G - 5, 64, G, C, true, false); leg(82, y(94), 101, G, C, false, false); tail(tl, C, 7.5, true); }
    else for (const [x, off, hind] of [[50, 0, true], [77, 0.5, false]]) { const f = walk ? foot(ph, off, 0.66, 19, 5) : [hind ? 0 : 1, 0]; leg(x, y(94), x + 1 + f[0], G - f[1], C, hind, false); }
    if (zed) ribs(body);
    wing([76, y(82)], K, F0, [58, y(88)], C, false);
    mouth = head(HD[0], HD[1], HD[2], open, C, !shut, male, kid);
  });
  s.mouth = mouth; return { img, ax: 70, ay: GROUND, mouth };
}
function flying(c, s, t, C, male, hot, kid, breath) {
  const dive = c.s === 'dive', haul = c.s === 'haul', climb = s.vz > 0.25 || c.s === 'up' || haul, glide = c.s === 'soar' && !climb && Math.sin(t * 0.55 + s.q * 7) > -0.1;
  s.wing += s.dt * (dive ? 0 : glide ? 0.12 : haul ? 1.5 : climb ? 1.35 : 0.95);
  s.beat = (s.beat ?? 0) + ((dive ? 0.62 : glide ? 0.16 + Math.sin(t * 1.3) * 0.06 : Math.sin(s.wing * TAU)) - (s.beat ?? 0)) * Math.min(1, s.dt * 16); s.lag = (s.lag ?? 0) + (s.beat - (s.lag ?? 0)) * Math.min(1, s.dt * 11);
  const e = Math.round(Math.max(-0.7, s.beat) * 9) / 9, lag = Math.round((s.beat + (s.lag - s.beat) * 1.7) * 9) / 9, wave = Math.round(Math.sin(t * 2.4 + s.q * 6) * 3) / 3, open = hot ? 1 : C.rot ? 0.5 : 0, shut = !C.rot && blink(s, t), grip = haul || dive ? 1 : 0;
  let mouth = s.mouth ?? [130, 60];
  const img = bake(s, `${C.rot ? 'z' : ''}${C.fed ? 1 : 0}f${c.tint}${male ? 1 : 0}${c.young ? 1 : 0}|${e}|${lag}|${wave}|${open}|${grip}|${dive ? 1 : 0}|${shut ? 1 : 0}`, W, H, () => {
    const up = e * 2.2, y = v => v + 16 + up, body = [[56, y(72), 8], [67, y(70), 10], [79, y(67), 10.4], [87, y(64), 8.4]], S = [80, y(61)], E = [57, y(70)], tp = clamp(lag, -0.8, 1);
    openWing([S[0] + 1, S[1] - 1], e, tp, -1, [E[0], E[1] - 3], C);
    const far = grip ? [[60, y(76), 66, y(93)], [82, y(73), 86, y(90)]] : [[58, y(74), 46, y(84)], [82, y(72), 78, y(83)]]; far.forEach(([a, b, f, g], i) => leg(a, b, f, g, C, !i, true));
    tail([[52, y(72)], [36, y(72) + wave], [22, y(66) - wave * 3], [6, y(72) + wave * 4]], C, 6.6);
    flesh(body, { base: C.base, back: C.back, belly: C.belly, backAt: -0.45, bellyAt: 0.45 }, { fur: { n: 0.15, s: 2.8, e: 0.4 } }); plates(body, C);
    const HD = C.rot ? [114, y(70) + wave * 2, 0.45] : dive ? [118, y(76), 0.5] : [116, y(54) - wave * 0.6, hot ? 0.3 : 0.08], neck = curve([[86, y(64)], [100, y(68)], dive ? [106, y(66)] : [100, y(56)], [HD[0] - 1, HD[1] + 1]], 8, 7.4, 4.3);
    flesh(neck, { base: C.base, back: C.back, belly: C.belly, backAt: -0.45, bellyAt: 0.35 }, { fur: { n: 0.14, s: 2.4 } }); plates(neck, C); spikes(neck, C, () => 1, 3.6, 3);
    if (C.rot) ribs(body);
    const near = grip ? [[56, y(76), 60, y(96)], [79, y(74), 80, y(93)]] : [[54, y(75), 41, y(87)], [79, y(73), 73, y(86)]]; near.forEach(([a, b, f, g], i) => leg(a, b, f, g, C, !i, false));
    mouth = head(HD[0], HD[1], HD[2], open, C, !shut, male, kid);
    openWing(S, e, tp, 1, E, C);
  });
  s.mouth = mouth; return { img, ax: 70, ay: 111, mouth };
}
export const FLAME = 60;                                                  // cuántos ticks dura una llamarada
