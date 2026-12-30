// La peste en los que nadan bajo el agua, vistos desde arriba (from-above.js). marks.js pinta las manchas sobre el cuadro, y en un cuerpo que
// gira y se dobla quedarían quietas mientras el animal pasa por debajo: acá cada mancha está pegada a su lugar del cuerpo y va con él.
// Copiado de los de verdad: el pez enfermo pierde el color, le salen manchas y llagas, nada flojo y se ladea (Merck Veterinary Manual, «Common
// signs of illness in fish»); a ballenas y delfines la viruela les deja redondeles claros con el borde oscuro («Viral diseases of marine mammals»).
import { PICK_INK } from './rig-kit.js?v=663';

// Cuánto se le nota, de 0 a 1 y en los mismos pasos que en tierra (markOf, en marks.js).
export const pestOf = ill => (ill?.k === 'mutageno' ? (ill.sev > 0.1 ? Math.min(1, Math.ceil(ill.sev * 8) / 8) : 0) : ill?.k === 'zombie' ? (ill.sev > 0.12 ? Math.min(1, Math.ceil(ill.sev * 8) / 8) : 0) : ill?.k === 'peste' && ill.sev > 0.18 ? Math.min(1, Math.ceil((ill.sev - 0.1) * 8) / 4) : 0);
const rnd = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const own = new WeakMap();
// s: lo que acaba de pintar bake (rig-kit.js). k: cuánto se le nota. seed: 0 a 1, el lugar de sus manchas. mid: el centro del cuadro.
// spot(u, v): el punto del cuerpo a u del hocico (0 a 1) y a v del lomo (-1 a 1), desde el centro. wide: el ancho mayor (medio cuerpo).
export function blight(s, k, seed, mid, spot, wide, rot = false, tox = false) {
  if (!k) return s.out;
  const w = s.out.width, h = s.out.height; let o = own.get(s);
  if (!o || o.c.width !== w || o.c.height !== h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const img = new ImageData(w, h); own.set(s, o = { c, img, pix: new Uint32Array(img.data.buffer) }); }
  const src = s.pix, dst = o.pix, fade = 0.5 * k;
  for (let i = 0; i < src.length; i++) {                                  // el color se le va: grisáceo, apenas verdoso
    const p = src[i]; if (!p || p === PICK_INK) { dst[i] = p; continue; }
    const r = p & 255, g = p >> 8 & 255, b = p >> 16 & 255; if (tox) { dst[i] = (Math.min(255, r + (r * 0.5 + 100 - r) * fade * 0.7) | Math.round(g * (1 - fade * 0.45)) << 8 | Math.min(255, b + (b * 0.5 + 95 - b) * fade * 0.7) << 16 | (p >>> 24) << 24) >>> 0; continue; }   // el Mutágeno: la piel afiebrada de rosa
    const m = r * 0.3 + g * 0.5 + b * 0.2 + 24;
    dst[i] = (Math.min(255, r + (m * (rot ? 0.8 : 1) - r) * fade * (rot ? 1.5 : 1)) | Math.min(255, g + (m + 5 - g) * fade * (rot ? 1.5 : 1)) << 8 | Math.min(255, b + (m * (rot ? 0.55 : 1) - 8 - b) * fade * (rot ? 1.4 : 1)) << 16 | (p >>> 24) << 24) >>> 0;
  }
  const n = Math.round((wide < 3 ? 1 : 3) + (wide < 3 ? 2 : 6) * k), q = Math.floor(seed * 9973);
  for (let j = 0; j < n; j++) {
    const u = 0.16 + 0.66 * ((j * 0.382 + rnd(q, 1)) % 1), v = (rnd(q, j + 10) - 0.5) * 1.3, [x, y] = spot(u, v), R = Math.max(0.9, Math.min(4.6, wide * 0.3 * (0.65 + 0.7 * rnd(q, j + 40))) * (0.6 + 0.4 * k));
    const X = x + mid + 1, Y = y + mid + 1, m = Math.ceil(R + 1);
    for (let b = Math.floor(Y) - m; b <= Y + m; b++) for (let a = Math.floor(X) - m; a <= X + m; a++) {
      if (a < 0 || b < 0 || a >= w || b >= h) continue;
      const i = b * w + a, p = src[i], da = a + 0.5 - X, db = b + 0.5 - Y, d = Math.hypot(da, db) / (R * (R < 1.6 ? 1 : 0.86 + 0.26 * Math.sin(Math.atan2(db, da) * 3 + j * 2.1 + q))); if (d > 1 || !p || p === PICK_INK) continue;
      const dark = (p & 255) * 0.3 + (p >> 8 & 255) * 0.5 + (p >> 16 & 255) * 0.2 < 92, rim = R > 2 && d > 0.62;
      const [r, g, l] = tox ? (rim ? [122, 40, 112] : da + db < -0.3 * R ? [255, 206, 242] : [222, 104, 194]) : rot ? (j % 3 ? (rim ? [86, 104, 54] : [52, 66, 34]) : (rim ? [122, 40, 44] : [84, 22, 30])) : dark ? (rim ? [112, 78, 138] : [184, 148, 200]) : (rim ? [146, 98, 160] : [106, 56, 124]);   // en una piel negra lo morado no se vería: ahí la mancha es clara con el borde oscuro
      const o0 = dst[i], f = rim ? 0.5 : 0.78, mix = (n, sh) => Math.round((o0 >> sh & 255) * (1 - f) + n * f);   // el borde se funde con la piel
      dst[i] = (mix(r, 0) | mix(g, 8) << 8 | mix(l, 16) << 16 | Math.max(p >>> 24, 215) << 24) >>> 0;
    }
  }
  if (rot && k > 0.9 && wide > 2) {                                       // zombie: el costado comido, con el espinazo y las espinas o las costillas (zombie-hurt.js, para los que se ven de arriba)
    const c = 0.36 + 0.18 * rnd(q, 90), side = rnd(q, 91) < 0.5 ? -1 : 1, half = 0.09, st = Math.max(0.018, half * 2 / Math.max(3, Math.round(wide * 0.9)));
    const set = (u, v, rgb) => { const [x, y] = spot(u, v), a = Math.floor(x + mid + 1), b = Math.floor(y + mid + 1), i = b * w + a; if (a >= 0 && b >= 0 && a < w && b < h && src[i] && src[i] !== PICK_INK) dst[i] = (rgb[0] | rgb[1] << 8 | rgb[2] << 16 | 255 << 24) >>> 0; };
    const dv = 0.4 / wide, du = half / Math.max(8, wide * 4);
    for (let u = -half; u <= half; u += du) for (let v = 0; v < 0.8 * Math.sqrt(1 - (u / half) ** 2); v += dv) set(c + u, v * side, v > 0.62 || Math.abs(u) > half * 0.8 ? [142, 42, 44] : [74, 22, 27]);
    for (let u = -half * 0.8; u <= half * 0.8; u += st * 2) for (let v = 0; v < 0.72 * Math.sqrt(1 - (u / half) ** 2); v += dv) set(c + u + v * 0.02, v * side, v > 0.45 ? [179, 164, 126] : [234, 223, 194]);
    for (let u = -half; u <= half; u += du) set(c + u, 0, [234, 223, 194]);
  }
  o.c.getContext('2d').putImageData(o.img, 0, 0);
  return o.c;
}
