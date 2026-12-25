// Leer los píxeles de un dibujo propio, sin el ruido que agregan algunos navegadores.
// Brave, Firefox y Safari en sus modos de privacidad, y varias extensiones, cambian un poquito lo que devuelve getImageData para que
// no se pueda reconocer el aparato. A simple vista no se nota, pero un punto vacío vuelve con transparencia 1 en vez de 0: quien
// pregunte "¿hay algo acá?" cree que sí y le pinta un borde negro alrededor (el tramado negro del lugar de reunión, v296).
// Por eso todo el que lea un lienzo usa esto, y para saber si dos puntos son del mismo color, `alike`.
const LOW = 8, HIGH = 247;
export function readPixels(ctx, w = ctx.canvas.width, h = ctx.canvas.height) {
  const img = ctx.getImageData(0, 0, w, h), d = img.data;
  for (let i = 3; i < d.length; i += 4) {
    if (d[i] === 0 || d[i] === 255) { if (!d[i]) d[i - 1] = d[i - 2] = d[i - 3] = 0; continue; }
    if (d[i] < LOW) d[i] = d[i - 1] = d[i - 2] = d[i - 3] = 0; else if (d[i] > HIGH) d[i] = 255;
  }
  return img;
}
const near = (a, b) => Math.abs((a & 255) - (b & 255)) < 4;
export const alike = (a, b) => a === b || (near(a, b) && near(a >>> 8, b >>> 8) && near(a >>> 16, b >>> 16) && near(a >>> 24, b >>> 24));
