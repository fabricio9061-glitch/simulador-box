// Las plumas: el ala plegada sobre el flanco y el ala abierta en vuelo (las usa avian.js y rig-heron.js).
// Como el pelaje de flesh.js, nada de rayas parejas: tres capas de plumas (las chicas del hombro, claras; las del medio; las
// largas de vuelo, oscuras), cada una con su borde y apoyada sobre la siguiente. C: { cov, wing, tip, spec (el espejo del pato) }.
import { put, lens, fine } from './rig-kit.js?v=568';
import { tones } from './pixel-light.js?v=568';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// Ala plegada: del hombro (x0, y0) a la punta (x1, y1), h de alto en su parte más ancha.
export function wingFold(x0, y0, x1, y1, h, C) {
  if (lens() > 1) { fine(k => wingFold(x0 * k, y0 * k, x1 * k, y1 * k, h * k, C)); return; }
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, vs = ux > 0 ? 1 : -1;   // v: hacia abajo
  const cov = tones(C.cov ?? C.wing), mid = tones(C.wing), fly = tones(C.tip ?? C.wing), spec = C.spec && tones(C.spec);
  const X0 = Math.floor(Math.min(x0, x1) - h), X1 = Math.ceil(Math.max(x0, x1) + h), Y0 = Math.floor(Math.min(y0, y1) - h), Y1 = Math.ceil(Math.max(y0, y1) + h);
  for (let j = Y0; j <= Y1; j++) for (let i = X0; i <= X1; i++) {
    const px = i + 0.5 - x0, py = j + 0.5 - y0, u = (px * ux + py * uy) / L, v = (px * -uy + py * ux) * vs / h;   // u: 0 hombro … 1 punta; v: -1 lomo … 1 panza
    if (u < -0.16 || u > 1.02) continue;
    const top = u < 0.1 ? -0.95 * Math.sqrt(Math.max(0, (u + 0.16) / 0.26)) : -0.95 + (u - 0.1) * 0.95, bot = u < 0.25 ? Math.sqrt(Math.max(0, (u + 0.16) / 0.41)) : 1 - (u - 0.25) * 1.12;   // redonda en el hombro, afinada en la punta
    if (v < top || v > bot) continue;
    const row = 0.4 + v * 0.1, row2 = 0.7 + v * 0.16;                      // hasta dónde llega cada capa: en escalera, como tejas
    const scal = ((Math.floor((v + 1) * h * 0.55) & 1) ? 0.05 : -0.03);
    let T, l;
    if (u < row + scal) { T = cov; l = v < top + 0.45 ? 4 : v > bot - 0.35 ? 2 : 3; if (u > row + scal - 1.1 / L) l = 2; }
    else if (u < row2 + scal) { T = spec && v > -0.1 && v < 0.62 ? spec : mid; l = T === spec ? (v < 0.25 ? 4 : 3) : v < top + 0.4 ? 4 : 3; if (u > row2 + scal - 1 / L && T !== spec) l = 2; }
    else { T = fly; l = (Math.floor((v - top) * h * 0.8) & 1) ? 2 : 3; if (v < top + 0.3) l = 4; }   // las largas: una clara, una oscura
    if (v > bot - 0.9 / h) l = Math.min(l, 1.5) | 0;                     // el borde de abajo, en sombra: despega el ala del cuerpo
    put(i, j, T[l]);
  }
}

// Ala abierta: hombro S, muñeca W, punta H. ch: hacia dónde cuelgan las plumas en el hombro (vector). dim: tonos que baja (el ala de atrás).
// o: { n (plumas de la mano), slot (0 punta cerrada y fina … 1 dedos separados), long (largo de las plumas de la mano) }
export function wingOpen(S, W, H, ch, C, o = {}, dim = 0) {
  const cov = tones(C.cov ?? C.wing), mid = tones(C.wing), fly = tones(C.fly ?? C.wing), tip = tones(C.tip ?? C.wing), at = (T, l) => T[clamp(l + dim, 0, 5)];
  const cl = Math.hypot(ch[0], ch[1]) || 1;
  const stroke = (x, y, dx, dy, len, f, k) => {                            // una pluma: del borde de adelante para atrás
    const n = Math.max(1, Math.round(len * 1.4));
    for (let q = 0; q <= n; q++) {
      const t = q / n, X = x + dx * len * t, Y = y + dy * len * t;
      put(X, Y, t < 0.2 ? at(cov, 4) : t < 0.46 ? at(cov, 3) : t < 0.56 ? at(mid, 2) : t > 1 - 1.2 / n && k ? at(C.edge ? tones(C.edge) : fly, 4) : at(fly, f ? 3 : 2));
    }
  };
  // la mano: plumas largas en abanico, de atrás para adelante, la primera es el borde del ala
  const hl = Math.hypot(H[0] - W[0], H[1] - W[1]) || 1, ha = Math.atan2(H[1] - W[1], H[0] - W[0]), ca = Math.atan2(ch[1], ch[0]);
  let da = ca - ha; if (da > Math.PI) da -= 2 * Math.PI; else if (da < -Math.PI) da += 2 * Math.PI;
  const n = o.n ?? 6, slot = o.slot ?? 0.6;
  for (let f = n - 1; f >= 0; f--) {
    const k = f / (n - 1), a = ha + da * k * 0.82, len = hl * (1 - k * k * 0.3) * (1 - k) + (cl * 0.98 + hl * 0.12) * k, m = Math.max(1, Math.round(len * 1.5));
    for (let q = 0; q <= m; q++) {
      const t = q / m, x = W[0] + Math.cos(a) * len * t, y = W[1] + Math.sin(a) * len * t, T = t < 0.3 ? cov : t < 0.5 ? mid : t > 0.62 && k < 0.75 ? tip : fly;
      const v = at(T, t < 0.3 ? 3 : f & 1 ? 2 : 3);
      put(x, y, v);
      if (t < 1 - slot * 0.42) put(x + Math.cos(a + Math.PI / 2 * Math.sign(da || 1)) * 0.8, y + Math.sin(a + Math.PI / 2 * Math.sign(da || 1)) * 0.8, v);   // más cerca de la muñeca las plumas se tocan; en la punta se abren
    }
  }
  // el brazo: las plumas de vuelo de adentro, una al lado de la otra
  const L = Math.max(1, Math.hypot(W[0] - S[0], W[1] - S[1])), N = Math.ceil(L * 1.5);
  for (let q = 0; q <= N; q++) { const t = q / N, len = cl * (0.86 + 0.14 * Math.sin(t * 9)); stroke(S[0] + (W[0] - S[0]) * t, S[1] + (W[1] - S[1]) * t, ch[0] / cl, ch[1] / cl, len, Math.floor(t * L * 0.62) & 1, o.edge); }
  // el borde de adelante, donde pega la luz
  const E = Math.ceil(hl * 0.5);
  for (let q = 0; q <= E; q++) put(W[0] + (H[0] - W[0]) * 0.5 * q / E, W[1] + (H[1] - W[1]) * 0.5 * q / E, at(cov, 4));
}

// Ala de piel (murciélago): entre los dedos, la membrana cuelga en ondas y deja pasar algo de luz.
export function wingSkin(S, W, H, ch, C) {
  const skin = tones(C.wing), bone = tones(C.bone ?? C.wing), A = Math.hypot(W[0] - S[0], W[1] - S[1]), L = A + Math.hypot(H[0] - W[0], H[1] - W[1]), N = Math.ceil(L * 2);
  for (let q = 0; q <= N; q++) {                                            // de a tiras: del brazo y los dedos cuelga la piel, comida en arco entre dedo y dedo
    const u = q / N, d = u * L, P = d < A ? [S, W, d / A] : [W, H, (d - A) / (L - A)], x = P[0][0] + (P[1][0] - P[0][0]) * P[2], y = P[0][1] + (P[1][1] - P[0][1]) * P[2];
    const w = u * 3, f = w - Math.floor(w), arc = Math.sin(f * Math.PI), len = Math.hypot(ch[0], ch[1]) * (1.08 - u * 0.75) * (1 - arc * 0.42) * (u > 0.97 ? 0.2 : 1), m = Math.max(1, Math.ceil(len * 1.5)), finger = u > 0.2 && (f < 0.12 || f > 0.9);
    for (let r = 0; r <= m; r++) { const t = r / m; put(x + ch[0] / 4 * len * t, y + len * t, finger ? bone[t > 0.7 ? 2 : 3] : skin[t < 0.25 ? 1 : t > 0.72 ? 3 : 2]); }
    put(x, y, bone[4]);
  }
}

// Cola abierta en abanico, vista de frente o de atrás: de (x, y) hacia la dirección a, len de largo, w de medio ancho.
export function tailFan(x, y, a, len, w, C) {
  const T = tones(C.tail ?? C.wing), E = tones(C.tailTip ?? C.tail ?? C.wing), n = Math.max(3, Math.round(w * 2) | 1);
  for (let f = 0; f < n; f++) {
    const k = f / (n - 1) * 2 - 1, L = len * (1 - k * k * 0.18), ax = a - k * Math.atan2(w, len), m = Math.ceil(L * 1.5);
    for (let q = 0; q <= m; q++) { const t = q / m; put(x + Math.cos(ax) * L * t, y + Math.sin(ax) * L * t, (t > 0.7 ? E : T)[f & 1 ? 2 : 3]); }
  }
}
