// La carne y el pelo: cómo se pinta cada parte del cuerpo de un animal (el esqueleto que la mueve está en body.js).
// Como la lava, el agua y los árboles: pocos tonos planos por material (seis, de tones() en pixel-light.js), cortados en
// manchas de borde limpio, sin tramado de puntitos. La luz sale de la forma: cada parte es redonda, lo de arriba mira al cielo.
// · El pelaje no es una textura encima: es un ruido grueso pegado al cuerpo (camina con él) que corre el borde entre un tono
//   y otro y despareja la silueta, así el corte entre luz y sombra cae en mechones y no en una raya.
// · Una parte que está adelante (la pata, la cabeza) le hace sombra a la que tiene atrás: se separan sin dibujar una línea.
import { R, put, peek, line, lens, fine } from './rig-kit.js?v=678';
import { tones, dimOf } from './pixel-light.js?v=678';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// Ruido suave en dos dimensiones, -1 a 1, siempre el mismo.
const G = new Float32Array(1024);
{ let r = 48271; for (let i = 0; i < 1024; i++) { r = (r * 16807) % 2147483647; G[i] = r / 1073741823.5 - 1; } }
const g2 = (i, j) => G[(i * 57 + j * 131) & 1023];
export function tuft(x, y) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, h = y - j, u = f * f * (3 - 2 * f), v = h * h * (3 - 2 * h);
  return (g2(i, j) * (1 - u) + g2(i + 1, j) * u) * (1 - v) + (g2(i, j + 1) * (1 - u) + g2(i + 1, j + 1) * u) * v;
}
// Del lado del sol (0 sombra honda … 5 brillo). lit: -1 mira al suelo, 1 mira al cielo.
const level = lit => (lit > 0.98 ? 5 : lit > 0.62 ? 4 : lit > -0.02 ? 3 : lit > -0.5 ? 2 : 1);

// Una parte hecha de tramos redondos: S = [[x, y, radio], ...]. col: { base, back (lomo), belly (panza), backAt, bellyAt, spot }.
// o: { fur: { n (cuánto despareja los tonos), e (cuánto la silueta), s (largo del mechón), wool }, spots, u (desde dónde se
// cuenta el largo), bias (más clara o más oscura), plain (un solo color), seam (le hace sombra a lo de atrás) }
let MASK = [];
export function flesh(S, col, o = {}) {
  if (lens() > 1) {
    fine(k => flesh(S.map(p => [p[0] * k, p[1] * k, p[2] * k]), col, { ...o, u: (o.u ?? 0) * k, fur: o.fur && { ...o.fur, e: (o.fur.e ?? 0) * k, s: (o.fur.s ?? 2.2) * k }, spots: o.spots?.map(p => [p[0] * k, p[1], p[2] * k * k, p[3]]) }));
    return;
  }
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  const fur = o.fur, edge = fur?.e ?? 0, amp = fur?.n ?? 0.16, fs = 1 / (fur?.s ?? 2.2), u0 = o.u ?? 0, bias = (o.bias ?? 0) + (col.bias ?? 0);
  for (const [x, y, r] of S) { const q = r + edge; x0 = Math.min(x0, x - q); x1 = Math.max(x1, x + q); y0 = Math.min(y0, y - q); y1 = Math.max(y1, y + q); }
  const L = [0], base = tones(col.base), back = o.plain ? base : tones(col.back ?? col.base), belly = o.plain ? base : tones(col.belly ?? col.base), spot = col.spot && tones(col.spot);
  const backAt = col.backAt ?? -0.5, bellyAt = col.bellyAt ?? 0.5;
  for (let k = 1; k < S.length; k++) L.push(L[k - 1] + Math.hypot(S[k][0] - S[k - 1][0], S[k][1] - S[k - 1][1]));
  const n = Math.max(1, S.length - 1);
  if (o.seam) MASK = [];
  for (let j = Math.floor(y0); j <= Math.ceil(y1); j++) for (let i = Math.floor(x0); i <= Math.ceil(x1); i++) {
    const x = i + 0.5, y = j + 0.5;
    let best = 9, bv = 0, bu = 0, brr = 1;
    for (let k = 0; k < n; k++) {
      const A = S[k], Z = S[k + 1] ?? A, dx = Z[0] - A[0], dy = Z[1] - A[1], l2 = dx * dx + dy * dy || 1;
      const t = clamp(((x - A[0]) * dx + (y - A[1]) * dy) / l2, 0, 1), r = A[2] + (Z[2] - A[2]) * t, ox = x - A[0] - dx * t, oy = y - A[1] - dy * t;
      const d = Math.sqrt(ox * ox + oy * oy) / r;
      if (d < best) { best = d; bv = oy / r; bu = L[k] + ((L[k + 1] ?? 0) - L[k]) * t; brr = r; }
    }
    if (best > 1 + edge / brr) continue;
    const m = tuft((bu + u0) * fs, bv * brr * fs * 1.4 + 9);
    if (best > 1 && best > 1 + m * 1.6 * edge / brr) continue;            // la silueta despareja: un mechón asoma, otro no
    let T = bv < backAt + m * 0.22 ? back : bv > bellyAt - m * 0.2 ? belly : base;
    if (o.spots) for (const s of o.spots) {
      const du = bu - s[0], dv = (bv - s[1]) * brr, dd = (du * du + dv * dv) * (1 + m * 0.7);   // manchas de borde desparejo
      if (dd < s[2]) { T = s[3] && dd < s[2] * 0.3 ? tones(s[3]) : spot; break; }
    }
    let lit = -bv * 0.92 + Math.sqrt(Math.max(0, 1 - best * best)) * 0.42 - 0.1 + bias + m * amp;
    if (T === belly && belly !== base) lit = Math.max(lit + 0.35, -0.45);   // la panza clara recibe la luz que rebota del suelo
    if (fur?.wool) {                                                      // lana: rulos redondos, cada uno con su luz arriba y su sombra abajo
      const cu = (bu + u0) * 0.42 + (Math.floor(bv * brr * 0.42 + 40) & 1) * 0.5, cv = bv * brr * 0.42 + 40, fu = cu - Math.floor(cu) - 0.5, fv = cv - Math.floor(cv) - 0.5;
      lit += -fv * 1.5 + 0.12 - (fu * fu + fv * fv > 0.28 ? 0.45 : 0);
    }
    put(i, j, T[level(lit)]);
    if (o.seam) MASK.push(i, j);
  }
  if (o.seam) shadeAround();
}
// La sombra de contacto: lo que quedó pegado por abajo y por atrás a la parte recién pintada baja un tono.
function shadeAround(top = -99) {
  const own = new Set(), done = new Set();
  for (let k = 0; k < MASK.length; k += 2) own.add(MASK[k] * 256 + MASK[k + 1]);
  for (let k = 0; k < MASK.length; k += 2) for (const [dx, dy] of [[-1, 0], [0, 1]]) {
    const x = MASK[k] + dx, y = MASK[k + 1] + dy, id = x * 256 + y;
    if (y < top || own.has(id) || done.has(id)) continue;
    done.add(id);
    const v = peek(x, y); if (v) put(x, y, dimOf(v));
  }
}
// Óvalo con luz (la cabeza, el hocico, un ala).
export function voval(cx, cy, rx, ry, c, o) {
  if (lens() > 1) { fine(k => voval(cx * k, cy * k, rx * k, ry * k, c, o)); return; }
  const T = typeof c === 'string' ? tones(c) : null, C = T ? null : c, B = T ?? tones(C.base), K = C?.back ? tones(C.back) : B, Y = C?.belly ? tones(C.belly) : B, bias = o?.bias ?? 0;
  if (o?.seam) MASK = [];
  for (let j = Math.floor(cy - ry); j <= Math.ceil(cy + ry); j++) for (let i = Math.floor(cx - rx); i <= Math.ceil(cx + rx); i++) {
    const dx = (i + 0.5 - cx) / rx, dy = (j + 0.5 - cy) / ry, d = dx * dx + dy * dy;
    if (d > 1) continue;
    const M = dy < (C?.backAt ?? -0.4) ? K : dy > (C?.bellyAt ?? 0.4) ? Y : B;
    let lit = -dy * 0.92 + Math.sqrt(1 - d) * 0.42 - 0.1 + bias;
    if (M === Y && Y !== B) lit = Math.max(lit + 0.35, -0.45);
    put(i, j, M[level(lit)]);
    if (o?.seam) MASK.push(i, j);
  }
  if (o?.seam) shadeAround();
}
// Un miembro (pata, tramo de cola) de ancho w0 a w1. Los anchos son píxeles enteros en cada fila (o columna, si va acostado):
// así una pata fina no parpadea al moverse. Adelante le da la luz, atrás queda en sombra. dim: tonos que baja (la pata del
// otro lado). seam: le hace sombra al cuerpo, desde la fila top para abajo (más arriba se funde con él).
export function limb(x0, y0, x1, y1, w0, w1, c, dim = 0, seam = false, top = -99, bush = 0) {
  if (lens() > 1) { fine(k => limb(x0 * k, y0 * k, x1 * k, y1 * k, Math.max(w0, 1) * k, Math.max(w1, 1) * k, c, dim, seam, top * k, bush)); return; }
  if (w0 <= 1.2 && w1 <= 1.2) { line(x0, y0, x1, y1, c, 1); return; }
  const T = tones(c), dx = x1 - x0, dy = y1 - y0, up = Math.abs(dy) >= Math.abs(dx);
  if (seam) MASK = [];
  const a = up ? y0 : x0, b = up ? y1 : x1, n = Math.max(1, Math.round(Math.abs(b - a))), s = b < a ? -1 : 1;
  for (let k = 0; k <= n; k++) {
    const t = k / n, along = Math.round(a + s * k), mid = up ? x0 + dx * t : y0 + dy * t, w = Math.max(1, Math.round(w0 + (w1 - w0) * t)), from = Math.round(mid - w / 2);
    for (let q = 0; q < w; q++) {
      const f = w === 1 ? 0.5 : q / (w - 1);                              // 0 atrás (o arriba) … 1 adelante (o abajo)
      let lv = up ? (f < 0.26 && w > 1 ? 2 : f > 0.7 && w > 2 ? 4 : 3) : f < 0.3 ? 4 : f > 0.7 && w > 1 ? 2 : 3;
      if (bush) lv += tuft((bush + t) * 1.3, q * 0.7) > 0.45 ? 1 : tuft((bush + t) * 1.3, q * 0.7) < -0.5 ? -1 : 0;
      const X = up ? from + q : along, Y = up ? along : from + q;
      put(X, Y, T[clamp(lv + dim, 0, 5)]);
      if (seam) MASK.push(X, Y);
    }
  }
  if (seam) shadeAround(top);
}
