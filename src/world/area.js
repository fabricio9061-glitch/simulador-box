// Desde la isla de hielo (ice-isle.js) el mapa tiene más mar de un costado. Lo que depende de qué tan grande es la isla (cuántos panales, minas,
// animales) se cuenta sobre el mapa sin ese agregado, que siempre es de 4 por 3.
export const mapArea = (W, H) => Math.min(W, H * 4 / 3) * H;
