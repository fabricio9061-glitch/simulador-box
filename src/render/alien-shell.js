// Con qué se dibuja todo lo de los aliens: la cáscara redonda de tierra derretida, las burbujas de vidrio y sus colores. Lo usan alien-camp.js y alien-city.js.
import { dye, nz } from './build-kit.js?v=671';

const EL = 0.62, L = [-0.52, -0.34, 0.78];
export const SE = Math.sin(EL), CE = Math.cos(EL), PI = Math.PI;
export const SHELL = dye('#a89bb0'), EARTH = dye('#8d6f58'), GLOW = dye('#5fd8c6'), HULL = dye('#94a6b6'), CAP = dye('#66e0c0'), STEM = dye('#cfe6d8'), FLESH = dye('#8fcfa8');
// Donde toca la mirada al elipsoide de radio 1 y alto q. u, v: la pantalla, en radios. Devuelve [X, Y, Z] de adelante y de atrás (Z de 0 a q).
export function hits(u, v, q) {
  const a = CE * CE + SE * SE / (q * q), b = 2 * v * SE * CE * (1 / (q * q) - 1), c = u * u + v * v * (SE * SE + CE * CE / (q * q)) - 1, D = b * b - 4 * a * c; if (D < 0) return null;
  return [1, -1].map(s => { const k = (-b + s * Math.sqrt(D)) / (2 * a); return [u, v * SE - k * CE, v * CE + k * SE]; });
}
export const lit = ([X, Y, Z], q) => { const n = Math.hypot(X, Y, Z / (q * q)); return (X * L[0] + Y * L[1] + Z / (q * q) * L[2]) / n; };
// Una cáscara: skin(x, y, X, Y, h, luz) pinta cada punto de afuera (h: altura de 0 a 1). done: hasta qué altura está levantada.
export function shell(A, cx, cy, R, q, done, skin) {
  const top = Math.ceil(R * (q * CE + SE)) + 2;
  for (let y = cy - top; y <= cy + R; y++) for (let x = cx - R; x <= cx + R; x++) {
    const u = (x + 0.5 - cx) / R, v = (cy - y - 0.5) / R, H = hits(u, v, q);
    if (H && H[0][2] >= 0 && H[0][2] / q <= done) { const h = H[0][2] / q; if (done < 1 && h > done - 0.07) A.put(x, y, GLOW, 5); else skin(x, y, H[0][0], H[0][1], h, lit(H[0], q)); continue; }
    if (H && done < 1 && H[1][2] >= 0 && H[1][2] / q <= done) { A.put(x, y, H[1][2] / q > done - 0.05 ? GLOW : EARTH, H[1][2] / q > done - 0.05 ? 4 : 1.1 + H[1][0] * 0.7); continue; }
    const g = v / SE; if (done < 1 && u * u + g * g < 0.97) A.put(x, y, EARTH, 2 + (nz(x >> 1, y >> 1, 3) > 0.7 ? 0.8 : 0));
  }
}
// Una burbuja de vidrio con costillas: se ve oscuro adentro, con el brillo arriba a la izquierda. done: hasta dónde está soplada.
const PANE = dye('#4fa8b4');
export function bubble(A, cx, cy, R, q, done = 1) {
  const r = Math.max(4, Math.round(R * (0.35 + done * 0.65)));
  shell(A, cx, cy, r, q, done < 1 ? 0.35 + done * 0.6 : 1, (x, y, X, Y, h, d) => {
    const lon = Math.atan2(X, -Y), rib = Math.abs(((lon / (PI / 3) + 0.5) % 1 + 1) % 1 - 0.5) * Math.sqrt(Math.max(0, 1 - h * h)); if (h < 0.16) { A.put(x, y, SHELL, 2.4 + d * 2); return; }
    if (rib < 0.045 || h > 0.94) A.put(x, y, SHELL, 2.4 + d * 2.4); else A.put(x, y, PANE, d > 0.9 ? 5 : 1.4 + d * 2.3 + (h < 0.34 ? 0.8 : 0));
  });
}
