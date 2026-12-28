// Luz y borde de las criaturas, con las técnicas de pixel art de Codixel (github.com/mankidev/codixel, MIT):
// · Hue shifting: al oscurecer, el color se corre hacia el azul (las sombras son frías) y al aclarar, hacia el amarillo (la
//   luz del sol es cálida). Oscurecer mezclando con negro deja el color sucio y apagado.
// · Borde selectivo (selout): el contorno no es negro, sale del color de la parte que toca, oscuro y frío. Arriba (donde da
//   el sol) es un poco más claro que abajo, así el animal tiene volumen y no parece una calcomanía.
// · Luz de borde (rim light): los píxeles del cuerpo que dan al cielo se aclaran un paso, como si les pegara el sol de arriba.
// El sol viene de arriba (no de un costado) porque el dibujo se da vuelta cuando el animal mira para el otro lado.
// Los píxeles son enteros de 32 bits con el rojo en el byte bajo (como ImageData en Uint32Array).

// Un color con su luz cambiada: k < 1 lo oscurece (y lo corre hacia un azul violáceo), k > 1 lo aclara (hacia un amarillo
// tibio). cool: cuánto se corre (0 nada, 1 mucho). En RGB y no en HSL: en HSL los colores claros al oscurecerse se saturan de
// más (un rosado se vuelve rojo fuerte).
const COOL = [58, 62, 140], WARM = [255, 246, 206];
export function hueShade(r, g, b, k, cool = 1) {
  if (k < 1) {
    const t = (1 - k) * 0.55 * cool, Y = (r * 0.3 + g * 0.59 + b * 0.11) * k;   // la sombra más honda, más fría
    const c = [r, g, b].map((v, i) => v * (1 - t) + COOL[i] * t), Yc = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11 || 1;
    return c.map(v => Math.max(0, Math.min(255, Math.round(v * Y / Yc))));   // con la misma luz que oscurecer sin correr el color
  }
  const t = Math.min(1, k - 1);
  return [r, g, b].map((v, i) => Math.round(v + (WARM[i] - v) * t));
}
// Lo mismo con colores CSS '#rrggbb'.
export function hueShadeHex(c, k) {
  const n = parseInt(c.slice(1, 7), 16), [r, g, b] = hueShade((n >> 16) & 255, (n >> 8) & 255, n & 255, k);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

// Los seis tonos de un material, de la sombra honda al brillo (el cuarto es su color), ya convertidos a enteros. Es la misma
// idea que los follajes y las piedras: pocos tonos planos, la sombra fría y la luz tibia.
const STEPS = [0.46, 0.62, 0.81, 1, 1.15, 1.32], TONES = new Map();
export function tones(c) {
  let t = TONES.get(c);
  if (!t) {
    const n = parseInt(c.slice(1, 7), 16), rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    TONES.set(c, t = STEPS.map(k => pack(k === 1 ? rgb : hueShade(...rgb, k, k < 0.7 ? 0.85 : 0.7))));
  }
  return t;
}

const pack = ([r, g, b], a = 255) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
const unpack = v => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255];
const lum = v => ((v & 255) * 0.3 + ((v >>> 8) & 255) * 0.59 + ((v >>> 16) & 255) * 0.11) / 255;

// Colores ya calculados. Un Map tarda con números de 32 bits y esto se pregunta por cada punto de cada cuerpo: una tabla fija, y si dos
// colores caen en el mismo lugar se calcula de nuevo.
const table = f => {
  const K = new Uint32Array(8192), V = new Uint32Array(8192);
  return v => { const i = Math.imul(v, 0x9E3779B1) >>> 19; if (K[i] === v) return V[i]; K[i] = v; return (V[i] = f(v)); };
};

// Borde: el color de la parte de al lado, oscuro y frío. lit: el borde de arriba (más claro).
const OUT = new Map(), OUT_LIT = new Map();
export function outlineOf(v, lit) {
  const M = lit ? OUT_LIT : OUT;
  let o = M.get(v);
  if (o === undefined) {
    const L = lum(v), k = L < 0.25 ? (lit ? 0.75 : 0.6) : lit ? 0.5 : 0.36;   // si la parte ya es oscura, el borde apenas más
    o = pack(hueShade(...unpack(v), k, 0.8));                         // el borde, menos saturado: no se ve como un trazo de color
    M.set(v, o);
  }
  return o;
}
// El borde de las criaturas: más suave que el de las cosas quietas y según lo clara que es la parte (un animal blanco con el
// borde casi negro parece una calcomanía).
const EDGE = [false, true].map(lit => table(v => {
  const L = lum(v), k = L < 0.2 ? (lit ? 0.85 : 0.65) : L < 0.6 ? (lit ? 0.6 : 0.44) : lit ? 0.62 : 0.46;
  return pack(hueShade(...unpack(v), k, 0.75));
}));
export const edgeOf = (v, lit) => EDGE[lit ? 1 : 0](v);
// Luz de borde: un paso más claro y cálido. Los píxeles muy oscuros (ojos, nariz, pezuñas) no se tocan.
export const rimOf = table(v => (lum(v) < 0.18 ? v : pack(hueShade(...unpack(v), 1.14), (v >>> 24) & 255)));

// Un paso más oscuro (la sombra que una parte le hace a la que tiene atrás).
export const dimOf = table(v => pack(hueShade(...unpack(v), 0.72, 0.8), (v >>> 24) & 255));

// Pinta el cuadro terminado en pix (ow × oh, con un píxel de margen): el cuerpo con su luz de borde y el contorno
// selectivo. buf: el cuerpo pintado, de a BW por fila (0 donde está vacío; usa w × h). ink: si viene, el contorno es de ese color
// (la criatura elegida, en amarillo).
export function lightAndOutline(pix, ow, w, h, buf, BW, ink = 0) {
  const lit = EDGE[1], low = EDGE[0];
  for (let j = 0; j < h; j++) for (let i = 0, p = j * BW, o = (j + 1) * ow + 1; i < w; i++, p++, o++) {
    const v = buf[p];
    if (v) pix[o] = ink !== -2 && !(j > 0 && buf[p - BW]) && j < h - 1 && buf[p + BW] ? rimOf(v) : v;   // le da el cielo arriba (y no es un píxel suelto)
  }
  if (ink < 0) return;                                                   // sin contorno
  for (let j = -1; j <= h; j++) {
    const on = j >= 0 && j < h, dn = j + 1 < h, up = j > 0;
    for (let i = -1, p = j * BW - 1, o = (j + 1) * ow; i <= w; i++, p++, o++) {
      const inX = i >= 0 && i < w;
      if (on && inX && buf[p]) continue;
      // el borde toma el color de la parte que toca: la de abajo si está arriba del cuerpo (le da el sol: más claro)
      const d = dn && inX ? buf[p + BW] : 0; if (d) { pix[o] = ink || lit(d); continue; }
      const q = (up && inX && buf[p - BW]) || (on && i > 0 && buf[p - 1]) || (on && i < w - 1 && buf[p + 1]);
      if (q) pix[o] = ink || low(q);
    }
  }
}
