// El caparazón de las tortugas (la de tierra: tortoise-body.js; la marina: sea-turtle.js), visto de costado. No es un dibujo:
// cada píxel sabe en qué placa cae. Abajo, las placas chicas del borde, que sobresale; al costado, tres o cuatro placas grandes; arriba,
// las del lomo, a contrapaso. Cada placa creció en anillos: el centro viejo claro, el anillo de afuera oscuro y la juntura honda.
// Estas dos especies se pintan con el píxel más fino (K por cada uno del cuerpo de body.js): son chicas y las placas no entraban.
import { put, clamp } from './rig-kit.js?v=298';
import { tones } from './pixel-light.js?v=298';

export const K = 1.5;
const frac = v => v - Math.floor(v);
// (mx, my): el medio del borde de abajo; a: inclinación; up -1: patas para arriba (la luz le da a la panza, la cúpula queda en sombra).
// G: { L, H medidas; e: qué tan alta y llena es la cúpula; lean: más alta adelante; n: placas del costado; rim: alto del borde }
export function carapace(mx, my, a, up, G, c) {
  const { L, H, e = 2.3, lean = 0, n = 4, rim = 0.15 } = G, ca = Math.cos(a), sa = Math.sin(a);
  const P = tones(c.plate), S = tones(c.shell), J = tones(c.seam), E = tones(c.edge), D = tones(c.edgeD);
  for (let y = Math.floor(my - L - 3); y <= my + L + 3; y++) for (let x = Math.floor(mx - L - 3); x <= mx + L + 3; x++) {
    const dx = x + 0.5 - mx, dy = y + 0.5 - my, i = dx * ca + dy * sa, j = (-dx * sa + dy * ca) * up, u = i / L, v = -j / H / (1 + u * lean);
    if (v < -0.12 || v > 1) continue;
    const w = v < rim * 0.6 ? 1.05 - Math.max(0, -v) * 0.9 : Math.sqrt(Math.max(0, 1 - Math.max(0, v) ** e));
    if (Math.abs(u) > w) continue;
    let lit = (up > 0 ? 2.1 + v * 2 : 3 - v * 2) - Math.abs(u) ** 3 * 0.7 + u * 0.15, T;
    if (v < rim) {                                                        // las placas del borde
      const f = frac(i / (L / 2.2) + 0.5) * L / 2.2;
      T = f < 1 ? D : E; lit += (v > rim * 0.4 ? 0.9 : 0) + (f < 1 ? 0.6 : 0);
    } else {
      const split = 0.7 - 0.3 * u * u, top = v > split, k = u / Math.max(0.2, w) * n / 2 + (top ? 0.5 : 0), wide = L * w / (n / 2);
      const h0 = top ? split : rim, h1 = top ? 1.12 : split, f = frac(k), ex = Math.min(f, 1 - f) * wide, ey = Math.min(v - h0, h1 - v) * H;
      if (f * wide < 1 || (v - h0) * H < 1) { T = J; lit += 0.4; }
      else if (!top && Math.min(ex, ey) < 1.25 && wide > 3.5) { T = S; lit += (v - h0) / (h1 - h0) > 0.5 ? 0.3 : -0.3; }   // el anillo de afuera: cada placa es un bulto con su luz
      else { T = P; lit += 0.4 + ((v - h0) / (h1 - h0) - 0.5) * 1.2; }
    }
    put(x, y, T[clamp(Math.round(lit), 0, 5)]);
  }
}
