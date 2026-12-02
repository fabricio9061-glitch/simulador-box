// Efectos visuales pasajeros que la simulación pide y el dibujo muestra: textos flotantes.
// La simulación solo agrega; el render los borra cuando terminan.
export const floaters = [];
export function floatText(x, y, text, color = '#f4f1ea') {
  if (floaters.length > 60) floaters.shift();
  floaters.push({ x, y, text, color, born: performance.now() });
}
